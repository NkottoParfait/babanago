import prisma from '../config/db.js';

export const getDashboardStats = async (req, res) => {
  try {
    const [pendingDrivers, usersCount, suspendedUsers, openReports, vipDrivers] = await Promise.all([
      prisma.user.count({ where: { driverStatus: 'PENDING' } }),
      prisma.user.count(),
      prisma.user.count({ where: { accountStatus: 'SUSPENDED' } }),
      prisma.report.count({ where: { status: { in: ['OPEN', 'IN_REVIEW'] } } }),
      prisma.user.count({ where: { subscriptionTier: { in: ['VIP', 'PREMIUM'] } } }),
    ]);
    return res.json({ stats: { pendingDrivers, usersCount, suspendedUsers, openReports, vipDrivers } });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const listUsers = async (req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      driverStatus: true,
      accountStatus: true,
      licenseNumber: true,
      cniNumber: true,
      cniDocumentUrl: true,
      cniIssueDate: true,
      cniExpiryDate: true,
      licenseDocumentUrl: true,
      licenseIssueDate: true,
      licenseExpiryDate: true,
      driverBio: true,
      driverApplicationUpdatedAt: true,
      subscriptionTier: true,
      ratingAvg: true,
      createdAt: true,
      vehicles: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  return res.json({ users });
};

export const validateDriverApplication = async (req, res) => {
  const { decision } = req.body;
  if (!['APPROVED', 'REJECTED', 'COMPLEMENT_REQUESTED'].includes(decision)) {
    return res.status(400).json({ message: 'Décision invalide.' });
  }

  try {
    const existing = await prisma.user.findUnique({ where: { id: req.params.userId } });
    if (!existing) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }

    const isApproved = decision === 'APPROVED';
    const user = await prisma.user.update({
      where: { id: req.params.userId },
      data: {
        driverStatus: decision,
        role: isApproved ? 'DRIVER' : 'PASSENGER',
      },
    });

    await prisma.notification.create({
      data: {
        userId: existing.id,
        type: `DRIVER_APPLICATION_${decision}`,
        title: decision === 'APPROVED'
          ? 'Dossier conducteur validé'
          : decision === 'COMPLEMENT_REQUESTED'
            ? 'Complément demandé'
            : 'Dossier conducteur refusé',
        message: decision === 'APPROVED'
          ? 'Votre demande a été validée. Vous pouvez désormais accéder à l’espace conducteur.'
          : decision === 'COMPLEMENT_REQUESTED'
            ? 'L’administration demande des informations ou pièces supplémentaires.'
            : 'Votre demande a été refusée. Consultez votre dossier pour les prochaines étapes.',
      },
    });

    return res.json({
      message: decision === 'APPROVED'
        ? 'Dossier conducteur validé. Le compte dispose maintenant des droits conducteur permanents.'
        : decision === 'COMPLEMENT_REQUESTED'
          ? 'Complément demandé au candidat conducteur.'
          : 'Dossier conducteur refusé.',
      user,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Impossible de mettre à jour le dossier conducteur.', error: error.message });
  }
};

export const toggleUserSuspension = async (req, res) => {
  const { accountStatus } = req.body; // ACTIVE ou SUSPENDED
  const user = await prisma.user.update({
    where: { id: req.params.userId },
    data: { accountStatus },
  });
  return res.json({ message: 'Statut du compte mis à jour.', user });
};

export const createReport = async (req, res) => {
  try {
    const { bookingId, reportedId, reason, description } = req.body;
    if (!reportedId || !reason?.trim() || !description?.trim()) {
      return res.status(400).json({ message: 'La personne concernée, le motif et la description sont requis.' });
    }

    if (bookingId) {
      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { trip: true },
      });
      if (!booking) return res.status(404).json({ message: 'Réservation introuvable.' });
      const isParticipant = booking.passengerId === req.user.id || booking.trip.driverId === req.user.id;
      if (!isParticipant) return res.status(403).json({ message: 'Vous ne pouvez pas signaler cette réservation.' });
      const expectedReportedId = req.user.id === booking.passengerId ? booking.trip.driverId : booking.passengerId;
      if (reportedId !== expectedReportedId) return res.status(400).json({ message: 'La personne signalée ne correspond pas à cette réservation.' });
    }

    const [report, reporter, admins] = await Promise.all([
      prisma.report.create({
        data: {
          bookingId: bookingId || null,
          reporterId: req.user.id,
          reportedId,
          reason: reason.trim(),
          description: description.trim(),
        },
      }),
      prisma.user.findUnique({ where: { id: req.user.id }, select: { fullName: true } }),
      prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } }),
    ]);

    if (admins.length) {
      await prisma.notification.createMany({
        data: admins.map((admin) => ({
          userId: admin.id,
          type: 'REPORT_CREATED',
          title: 'Nouveau litige reçu',
          message: `${reporter?.fullName || 'Un utilisateur'} a signalé : ${reason.trim()}.`,
        })),
      });
    }

    await prisma.notification.create({
      data: {
        userId: req.user.id,
        type: 'REPORT_SUBMITTED',
        title: 'Signalement transmis',
        message: 'Votre litige a été transmis à l’administration. Il sera examiné prochainement.',
      },
    });

    return res.status(201).json({ message: 'Signalement transmis à l’administration.', report });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const listReports = async (req, res) => {
  const reports = await prisma.report.findMany({
    include: {
      reporter: { select: { id: true, fullName: true, email: true } },
      reported: { select: { id: true, fullName: true, email: true, accountStatus: true } },
      booking: { include: { trip: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return res.json({ reports });
};

export const resolveReport = async (req, res) => {
  const { status, adminNote } = req.body; // RESOLVED | DISMISSED | IN_REVIEW
  if (!['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'].includes(status)) {
    return res.status(400).json({ message: 'Statut de litige invalide.' });
  }

  const existing = await prisma.report.findUnique({ where: { id: req.params.reportId } });
  if (!existing) return res.status(404).json({ message: 'Litige introuvable.' });

  const report = await prisma.report.update({
    where: { id: req.params.reportId },
    data: { status, adminNote: adminNote || '' },
  });

  if (status === 'RESOLVED' || status === 'DISMISSED') {
    await prisma.notification.createMany({
      data: [existing.reporterId, existing.reportedId].map((userId) => ({
        userId,
        type: `REPORT_${status}`,
        title: status === 'RESOLVED' ? 'Litige résolu' : 'Litige examiné',
        message: status === 'RESOLVED'
          ? 'L’administration a résolu ce litige. Consultez les détails dans vos notifications.'
          : 'L’administration a examiné ce litige et l’a clôturé sans suite.',
      })),
    });
  }

  return res.json({ message: 'Litige mis à jour.', report });
};
