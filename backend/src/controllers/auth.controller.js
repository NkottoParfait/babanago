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

const MAX_AVATAR_SIZE = 1024 * 1024;

const isValidAvatarDataUrl = (value) => {
  if (typeof value !== 'string') return false;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;

  const [, format, encoded] = match;
  const image = Buffer.from(encoded, 'base64');
  if (!image.length || image.length > MAX_AVATAR_SIZE || image.toString('base64') !== encoded) return false;

  if (format === 'jpeg') return image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
  if (format === 'png') return image.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return image.toString('ascii', 0, 4) === 'RIFF' && image.toString('ascii', 8, 12) === 'WEBP';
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

export const updateAvatar = async (req, res) => {
  const avatarDataUrl = req.body?.avatarDataUrl;
  if (avatarDataUrl !== null && !isValidAvatarDataUrl(avatarDataUrl)) {
    return res.status(400).json({ message: 'Photo invalide. Choisissez un fichier JPEG, PNG ou WebP de 1 Mo maximum.' });
  }

  try {
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: { avatarUrl: avatarDataUrl },
    });
    return res.json({ user: sanitizeUser(updated) });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la photo de profil:', error);
    return res.status(500).json({ message: 'Impossible de mettre à jour la photo de profil.' });
  }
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
