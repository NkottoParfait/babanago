import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import prisma from '../config/db.js';
import { sendVerificationCode } from '../services/email.service.js';

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sanitizeUser = (u) => {
  const {
    passwordHash,
    verificationCodeHash,
    verificationCodeExpiresAt,
    verificationAttempts,
    verificationLastSentAt,
    ...safe
  } = u;
  return safe;
};

const hashCode = (code) => crypto.createHash('sha256').update(code).digest('hex');

const generateCode = () => crypto.randomInt(100000, 1000000).toString();

const getOtpConfig = () => ({
  ttlMinutes: Number(process.env.EMAIL_OTP_TTL_MINUTES || 10),
  cooldownSeconds: Number(process.env.EMAIL_RESEND_COOLDOWN_SECONDS || 60),
  maxAttempts: Number(process.env.EMAIL_MAX_ATTEMPTS || 5),
});

const createAndStoreCode = async (user) => {
  const { ttlMinutes } = getOtpConfig();
  const code = generateCode();
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      isVerified: false,
      verificationCodeHash: hashCode(code),
      verificationCodeExpiresAt: expiresAt,
      verificationAttempts: 0,
      verificationLastSentAt: new Date(),
    },
  });

  await sendVerificationCode({
    email: updated.email,
    fullName: updated.fullName,
    code,
    expiresMinutes: ttlMinutes,
  });

  return updated;
};

export const register = async (req, res) => {
  try {
    const { fullName, email, phone, password } = req.body;
    if (!fullName || !email || !phone || !password) {
      return res.status(400).json({ message: 'Tous les champs sont obligatoires.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: normalizedEmail }, { phone }] },
    });

    if (existing) {
      return res.status(409).json({ message: 'Un compte existe déjà avec cet e-mail ou ce numéro.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        fullName,
        email: normalizedEmail,
        phone,
        passwordHash,
        role: 'PASSENGER',
        driverStatus: 'NONE',
        isVerified: true,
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

export const verifyEmail = async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !/^\d{6}$/.test(String(code || ''))) {
      return res.status(400).json({ code: 'INVALID_CODE_FORMAT', message: 'Saisissez le code à 6 chiffres.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!user) {
      return res.status(404).json({ code: 'USER_NOT_FOUND', message: 'Compte introuvable.' });
    }
    if (user.isVerified) {
      return res.status(200).json({ message: 'Adresse e-mail déjà vérifiée.', token: signToken(user), user: sanitizeUser(user) });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { isVerified: true },
        include: { vehicles: true },
      });
    }

    const { maxAttempts } = getOtpConfig();
    if (user.verificationAttempts >= maxAttempts) {
      return res.status(429).json({ code: 'TOO_MANY_ATTEMPTS', message: 'Trop de tentatives. Renvoyez un nouveau code.' });
    }

    if (!user.verificationCodeExpiresAt || user.verificationCodeExpiresAt.getTime() < Date.now()) {
      return res.status(410).json({ code: 'CODE_EXPIRED', message: 'Ce code a expiré. Renvoyez un nouveau code.' });
    }

    if (!user.verificationCodeHash || hashCode(String(code)) !== user.verificationCodeHash) {
      const attempts = user.verificationAttempts + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: { verificationAttempts: attempts },
      });
      return res.status(400).json({
        code: attempts >= maxAttempts ? 'TOO_MANY_ATTEMPTS' : 'INVALID_CODE',
        message: attempts >= maxAttempts
          ? 'Trop de tentatives. Renvoyez un nouveau code.'
          : 'Code incorrect. Vérifiez les 6 chiffres reçus.',
      });
    }

    const verifiedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        verificationCodeHash: null,
        verificationCodeExpiresAt: null,
        verificationAttempts: 0,
        verificationLastSentAt: null,
      },
    });

    return res.json({
      message: 'Adresse e-mail vérifiée avec succès.',
      token: signToken(verifiedUser),
      user: sanitizeUser(verifiedUser),
    });
  } catch (error) {
    return res.status(500).json({ code: 'VERIFICATION_ERROR', message: 'Impossible de vérifier le code.', error: error.message });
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
    const {
      licenseNumber, cniNumber, cniIssueDate, cniExpiryDate,
      licenseIssueDate, licenseExpiryDate, driverBio, brandModel,
      plateNumber, color, seats, hasAC, hasTrunk,
    } = req.body;

    if (!licenseNumber || !cniNumber || !brandModel || !plateNumber) {
      return res.status(400).json({ message: 'Permis, CNI et informations du véhicule sont requis.' });
    }

    const fileUrl = (field) => {
      const file = req.files?.[field]?.[0];
      return file ? `/uploads/driver-documents/${file.filename}` : undefined;
    };

    const cniDocumentUrl = fileUrl('cniDocument');
    const licenseDocumentUrl = fileUrl('licenseDocument');
    const registrationDocumentUrl = fileUrl('registrationDocument');
    const insuranceDocumentUrl = fileUrl('insuranceDocument');
    const technicalInspectionUrl = fileUrl('technicalInspection');

    const existingVehicle = await prisma.vehicle.findFirst({ where: { driverId: req.user.id } });

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        licenseNumber,
        cniNumber,
        cniIssueDate: cniIssueDate ? new Date(cniIssueDate) : null,
        cniExpiryDate: cniExpiryDate ? new Date(cniExpiryDate) : null,
        licenseIssueDate: licenseIssueDate ? new Date(licenseIssueDate) : null,
        licenseExpiryDate: licenseExpiryDate ? new Date(licenseExpiryDate) : null,
        driverBio: driverBio || '',
        driverStatus: 'PENDING',
        driverApplicationUpdatedAt: new Date(),
        ...(cniDocumentUrl ? { cniDocumentUrl } : {}),
        ...(licenseDocumentUrl ? { licenseDocumentUrl } : {}),
        ...(existingVehicle ? {} : { vehicles: { create: {
          brandModel,
          plateNumber,
          color: color || 'Gris',
          seats: Number(seats) || 4,
          hasAC: String(hasAC) === 'true',
          hasTrunk: String(hasTrunk) !== 'false',
          ...(registrationDocumentUrl ? { registrationDocumentUrl } : {}),
          ...(insuranceDocumentUrl ? { insuranceDocumentUrl } : {}),
          ...(technicalInspectionUrl ? { technicalInspectionUrl } : {}),
        } } }),
      },
      include: { vehicles: true },
    });

    if (existingVehicle) {
      await prisma.vehicle.update({
        where: { id: existingVehicle.id },
        data: {
          brandModel,
          plateNumber,
          color: color || 'Gris',
          seats: Number(seats) || 4,
          hasAC: String(hasAC) === 'true',
          hasTrunk: String(hasTrunk) !== 'false',
          ...(registrationDocumentUrl ? { registrationDocumentUrl } : {}),
          ...(insuranceDocumentUrl ? { insuranceDocumentUrl } : {}),
          ...(technicalInspectionUrl ? { technicalInspectionUrl } : {}),
        },
      });
    }

    const refreshed = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { vehicles: true },
    });

    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true },
    });

    if (admins.length) {
      await prisma.notification.createMany({
        data: admins.map((admin) => ({
          userId: admin.id,
          type: 'DRIVER_APPLICATION',
          title: 'Nouvelle demande conducteur',
          message: `${refreshed.fullName} a soumis ou mis à jour son dossier conducteur.`,
        })),
      });
    }

    return res.json({
      message: 'Dossier conducteur soumis. En attente de validation par un administrateur.',
      user: sanitizeUser(refreshed),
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

export const resendVerificationCode = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Adresse e-mail requise.' });

    const normalizedEmail = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!user) return res.status(404).json({ code: 'USER_NOT_FOUND', message: 'Compte introuvable.' });
    if (user.isVerified) return res.status(400).json({ code: 'ALREADY_VERIFIED', message: 'Cette adresse e-mail est déjà vérifiée.' });

    const { cooldownSeconds, ttlMinutes } = getOtpConfig();
    if (user.verificationLastSentAt) {
      const elapsedSeconds = (Date.now() - user.verificationLastSentAt.getTime()) / 1000;
      if (elapsedSeconds < cooldownSeconds) {
        const retryAfter = Math.ceil(cooldownSeconds - elapsedSeconds);
        return res.status(429).json({
          code: 'RESEND_COOLDOWN',
          message: `Veuillez attendre ${retryAfter} seconde${retryAfter > 1 ? 's' : ''} avant de renvoyer le code.`,
          retryAfter,
        });
      }
    }

    await createAndStoreCode(user);

    return res.json({
      message: 'Un nouveau code a été envoyé.',
      expiresInSeconds: ttlMinutes * 60,
      retryAfter: cooldownSeconds,
    });
  } catch (error) {
    return res.status(500).json({ code: 'RESEND_ERROR', message: 'Impossible d’envoyer un nouveau code.', error: error.message });
  }
};

export const getNotifications = async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return res.json({ notifications });
  } catch (error) {
    return res.status(500).json({ message: 'Impossible de charger les notifications.', error: error.message });
  }
};

export const markNotificationsRead = async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });
    return res.json({ message: 'Notifications marquées comme lues.' });
  } catch (error) {
    return res.status(500).json({ message: 'Impossible de mettre à jour les notifications.', error: error.message });
  }
};
