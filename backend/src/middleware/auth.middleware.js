import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Accès non autorisé. Token manquant.' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!user) {
      return res.status(401).json({ message: 'Utilisateur introuvable.' });
    }
    if (user.accountStatus === 'SUSPENDED') {
      return res.status(403).json({ message: 'Votre compte est suspendu. Contactez un administrateur.' });
    }
    if (!user.isVerified) {
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Votre adresse e-mail doit être vérifiée.',
        email: user.email,
        requiresVerification: true,
      });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Session expirée ou token invalide.' });
  }
};

export const requireApprovedDriver = (req, res, next) => {
  if (req.user.role !== 'DRIVER' || req.user.driverStatus !== 'APPROVED') {
    return res.status(403).json({
      message: 'Accès réservé aux conducteurs validés par un administrateur.',
    });
  }
  next();
};

export const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Accès réservé aux administrateurs.' });
  }
  next();
};
