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
  if (!['APPROVED', 'REJECTED'].includes(decision)) {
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

    return res.json({
      message: isApproved
        ? 'Dossier conducteur validé. Le compte dispose maintenant des droits conducteur permanents.'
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
    const report = await prisma.report.create({
      data: {
        bookingId: bookingId || null,
        reporterId: req.user.id,
        reportedId,
        reason,
        description,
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
  const report = await prisma.report.update({
    where: { id: req.params.reportId },
    data: { status, adminNote: adminNote || '' },
  });
  return res.json({ message: 'Litige mis à jour.', report });
};
