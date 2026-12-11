import prisma from '../config/db.js';

export const createBooking = async (req, res) => {
  try {
    const { tripId, seatsBooked = 1, paymentMethod = 'MTN MoMo', pickupNote } = req.body;
    const trip = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) return res.status(404).json({ message: 'Trajet introuvable.' });
    if (trip.driverId === req.user.id) {
      return res.status(400).json({ message: 'Vous ne pouvez pas réserver votre propre trajet.' });
    }
    if (trip.availableSeats < Number(seatsBooked)) {
      return res.status(400).json({ message: 'Nombre de places insuffisant.' });
    }

    const totalPriceFcfa = trip.priceFcfa * Number(seatsBooked);
    const depositFcfa = Math.round((totalPriceFcfa * trip.depositPercent) / 100);
    const initialStatus = trip.instantBooking ? 'ACCEPTED' : 'PENDING';

    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          tripId,
          passengerId: req.user.id,
          seatsBooked: Number(seatsBooked),
          totalPriceFcfa,
          depositFcfa,
          paymentMethod,
          status: initialStatus,
          pickupNote: pickupNote || '',
        },
      });
      if (initialStatus === 'ACCEPTED') {
        await tx.trip.update({
          where: { id: tripId },
          data: { availableSeats: { decrement: Number(seatsBooked) } },
        });
      }
      return created;
    });

    return res.status(201).json({
      message: initialStatus === 'ACCEPTED' ? 'Réservation confirmée.' : 'Demande envoyée au conducteur.',
      booking,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la réservation.', error: error.message });
  }
};

export const myBookings = async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: {
        OR: [{ passengerId: req.user.id }, { trip: { driverId: req.user.id } }],
      },
      include: {
        trip: { include: { driver: { select: { id: true, fullName: true, phone: true, ratingAvg: true, subscriptionTier: true } } } },
        passenger: { select: { id: true, fullName: true, phone: true } },
        messages: { include: { sender: { select: { id: true, fullName: true } } }, orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ bookings });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur récupération réservations.', error: error.message });
  }
};

export const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body; // ACCEPTED | REJECTED | CANCELLED
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
      include: { trip: true },
    });
    if (!booking) return res.status(404).json({ message: 'Réservation introuvable.' });

    const isDriver = booking.trip.driverId === req.user.id;
    const isPassenger = booking.passengerId === req.user.id;
    if (!isDriver && !isPassenger) {
      return res.status(403).json({ message: 'Action non autorisée.' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (status === 'ACCEPTED' && booking.status === 'PENDING') {
        if (booking.trip.availableSeats < booking.seatsBooked) {
          throw new Error('Places insuffisantes pour accepter cette demande.');
        }
        await tx.trip.update({
          where: { id: booking.tripId },
          data: { availableSeats: { decrement: booking.seatsBooked } },
        });
      }
      if ((status === 'CANCELLED' || status === 'REJECTED') && booking.status === 'ACCEPTED') {
        await tx.trip.update({
          where: { id: booking.tripId },
          data: { availableSeats: { increment: booking.seatsBooked } },
        });
      }
      return tx.booking.update({ where: { id: booking.id }, data: { status } });
    });

    return res.json({ message: 'Statut mis à jour.', booking: updated });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ message: 'Message vide.' });
    const msg = await prisma.message.create({
      data: {
        bookingId: req.params.id,
        senderId: req.user.id,
        content: content.trim(),
      },
      include: { sender: { select: { id: true, fullName: true } } },
    });
    return res.status(201).json({ message: msg });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur envoi message.', error: error.message });
  }
};

export const createReview = async (req, res) => {
  try {
    const { tripId, driverId, rating, comment } = req.body;
    const stars = Math.min(5, Math.max(1, Number(rating)));
    const review = await prisma.review.create({
      data: {
        tripId,
        authorId: req.user.id,
        driverId,
        rating: stars,
        comment: comment || '',
      },
    });
    const agg = await prisma.review.aggregate({
      where: { driverId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await prisma.user.update({
      where: { id: driverId },
      data: {
        ratingAvg: Number((agg._avg.rating || 5).toFixed(1)),
        ratingCount: agg._count.rating,
      },
    });
    return res.status(201).json({ message: 'Note enregistrée.', review });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la notation.', error: error.message });
  }
};
