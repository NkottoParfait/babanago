import prisma from '../config/db.js';

export const listTrips = async (req, res) => {
  try {
    const { from, to, date, maxPrice } = req.query;
    const where = {
      isActive: true,
      availableSeats: { gt: 0 },
      ...(from ? { departureCity: { contains: from, mode: 'insensitive' } } : {}),
      ...(to ? { arrivalCity: { contains: to, mode: 'insensitive' } } : {}),
      ...(date ? { departureDate: { contains: date, mode: 'insensitive' } } : {}),
      ...(maxPrice ? { priceFcfa: { lte: Number(maxPrice) } } : {}),
    };

    const trips = await prisma.trip.findMany({
      where,
      include: {
        driver: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            ratingAvg: true,
            ratingCount: true,
            subscriptionTier: true,
            driverStatus: true,
          },
        },
        vehicle: true,
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    // Prioriser VIP puis PREMIUM en tête de liste
    const tierRank = { VIP: 0, PREMIUM: 1, FREE: 2 };
    trips.sort((a, b) => (tierRank[a.driver.subscriptionTier] ?? 2) - (tierRank[b.driver.subscriptionTier] ?? 2));

    return res.json({ trips });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la récupération des trajets.', error: error.message });
  }
};

export const getTripById = async (req, res) => {
  try {
    const trip = await prisma.trip.findUnique({
      where: { id: req.params.id },
      include: {
        driver: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            avatarUrl: true,
            driverBio: true,
            ratingAvg: true,
            ratingCount: true,
            subscriptionTier: true,
            driverStatus: true,
          },
        },
        vehicle: true,
        reviews: {
          include: { author: { select: { fullName: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!trip) return res.status(404).json({ message: 'Trajet introuvable.' });
    return res.json({ trip });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur serveur.', error: error.message });
  }
};

export const createTrip = async (req, res) => {
  try {
    const {
      vehicleId,
      departureCity,
      departurePoint,
      arrivalCity,
      arrivalPoint,
      departureDate,
      departureTime,
      durationLabel,
      priceFcfa,
      depositPercent,
      totalSeats,
      instantBooking,
      notes,
    } = req.body;

    const seats = Number(totalSeats);
    const trip = await prisma.trip.create({
      data: {
        driverId: req.user.id,
        vehicleId: vehicleId || null,
        departureCity,
        departurePoint,
        arrivalCity,
        arrivalPoint,
        departureDate,
        departureTime,
        durationLabel: durationLabel || 'Direct',
        priceFcfa: Number(priceFcfa),
        depositPercent: Number(depositPercent) || 20,
        totalSeats: seats,
        availableSeats: seats,
        instantBooking: instantBooking !== undefined ? Boolean(instantBooking) : true,
        notes: notes || '',
      },
    });

    return res.status(201).json({ message: 'Trajet publié avec succès.', trip });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la publication du trajet.', error: error.message });
  }
};
