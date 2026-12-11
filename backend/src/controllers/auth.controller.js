import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sanitizeUser = (u) => {
  const { passwordHash, ...safe } = u;
  return safe;
};

export const register = async (req, res) => {
  try {
    const { fullName, email, phone, password } = req.body;
    if (!fullName || !email || !phone || !password) {
      return res.status(400).json({ message: 'Tous les champs sont obligatoires.' });
    }
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: email.toLowerCase() }, { phone }] },
    });
    if (existing) {
      return res.status(409).json({ message: 'Un compte existe déjà avec cet e-mail ou ce numéro.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    // Rôle PASSENGER par défaut selon le cahier des charges
    const user = await prisma.user.create({
      data: {
        fullName,
        email: email.toLowerCase(),
        phone,
        passwordHash,
        role: 'PASSENGER',
        driverStatus: 'NONE',
      },
    });
    return res.status(201).json({
      message: 'Inscription réussie avec le rôle Passager.',
      token: signToken(user),
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de l’inscription.', error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { vehicles: true },
    });
    if (!user) {
      return res.status(401).json({ message: 'Identifiants incorrects.' });
    }
    if (user.accountStatus === 'SUSPENDED') {
      return res.status(403).json({ message: 'Ce compte a été suspendu par l’administration.' });
    }
    if (user.role === 'ADMIN') {
      return res.status(403).json({ message: 'Les administrateurs doivent utiliser la page de connexion Administration.' });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Identifiants incorrects.' });
    }
    return res.json({
      token: signToken(user),
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la connexion.', error: error.message });
  }
};

export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email: email?.toLowerCase() } });

    if (!user || user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Accès réservé à un administrateur.' });
    }
    if (user.accountStatus === 'SUSPENDED') {
      return res.status(403).json({ message: 'Ce compte administrateur est suspendu.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Identifiants administrateur incorrects.' });
    }

    return res.json({ token: signToken(user), user: sanitizeUser(user) });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la connexion administrateur.', error: error.message });
  }
};

export const getMe = async (req, res) => {
  const fullUser = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { vehicles: true },
  });
  return res.json({ user: sanitizeUser(fullUser) });
};

export const applyDriver = async (req, res) => {
  try {
    const { licenseNumber, cniNumber, driverBio, brandModel, plateNumber, color, seats, hasAC, hasTrunk } = req.body;
    if (!licenseNumber || !cniNumber || !brandModel || !plateNumber) {
      return res.status(400).json({ message: 'Permis, CNI et informations du véhicule sont requis.' });
    }
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        licenseNumber,
        cniNumber,
        driverBio: driverBio || '',
        driverStatus: 'PENDING',
        vehicles: {
          create: {
            brandModel,
            plateNumber,
            color: color || 'Gris',
            seats: Number(seats) || 4,
            hasAC: Boolean(hasAC),
            hasTrunk: Boolean(hasTrunk),
          },
        },
      },
      include: { vehicles: true },
    });
    return res.json({
      message: 'Dossier conducteur soumis. En attente de validation par un administrateur.',
      user: sanitizeUser(updated),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la soumission du dossier.', error: error.message });
  }
};

export const upgradeSubscription = async (req, res) => {
  try {
    const { tier } = req.body; // PREMIUM ou VIP
    if (!['PREMIUM', 'VIP'].includes(tier)) {
      return res.status(400).json({ message: 'Offre invalide (PREMIUM ou VIP).' });
    }
    const ends = new Date();
    ends.setDate(ends.getDate() + 30);
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: { subscriptionTier: tier, subscriptionEnds: ends },
    });
    return res.json({
      message: `Offre ${tier} activée avec succès pour 30 jours.`,
      user: sanitizeUser(updated),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de l’activation de l’offre.', error: error.message });
  }
};
