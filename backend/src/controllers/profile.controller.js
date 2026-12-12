import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import prisma from '../config/db.js';

const uuidImageName = /^[0-9a-f-]{36}\.(?:jpg|png|webp|gif)$/i;

function getAvatarDirectory() {
  return path.resolve(
    process.env.AVATAR_UPLOAD_DIR || path.join(process.cwd(), 'uploads', 'avatars')
  );
}

function getImageExtension(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6))) return 'gif';
  return null;
}

function getManagedAvatarPath(avatarUrl) {
  if (!avatarUrl) return null;
  try {
    const pathname = new URL(avatarUrl, 'http://localhost').pathname;
    const prefix = '/uploads/avatars/';
    if (!pathname.startsWith(prefix)) return null;
    const filename = decodeURIComponent(pathname.slice(prefix.length));
    if (filename !== path.basename(filename) || !uuidImageName.test(filename)) return null;
    return path.join(getAvatarDirectory(), filename);
  } catch {
    return null;
  }
}

async function removeAvatarFile(avatarUrl) {
  const filePath = getManagedAvatarPath(avatarUrl);
  if (!filePath) return;
  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function isStrongPassword(password) {
  return typeof password === 'string' &&
    password.length >= 8 &&
    password.length <= 128 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password);
}

function getPublicApiOrigin(req) {
  const configuredOrigin = process.env.PUBLIC_API_URL || process.env.RENDER_EXTERNAL_URL;
  return new URL(configuredOrigin || `${req.protocol}://${req.get('host')}`).origin;
}

export const updateProfile = async (req, res) => {
  const body = req.body || {};
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.replace(/[\s().-]/g, '') : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const removeAvatar = !req.file && body.removeAvatar === 'true';
  let newAvatarPath;
  let newAvatarUrl;

  if (!fullName || fullName.length > 100) {
    return res.status(400).json({ message: 'Le nom / pseudo est obligatoire et ne peut dépasser 100 caractères.' });
  }
  if (firstName.length > 100) {
    return res.status(400).json({ message: 'Le prénom ne peut dépasser 100 caractères.' });
  }
  if (!/^\+?\d{8,15}$/.test(phone)) {
    return res.status(400).json({ message: 'Entrez un numéro de téléphone valide avec son indicatif.' });
  }
  if (address.length > 250) {
    return res.status(400).json({ message: 'L’adresse ne peut dépasser 250 caractères.' });
  }

  try {
    if (req.file) {
      const extension = getImageExtension(req.file.buffer);
      if (!extension) {
        return res.status(400).json({ message: 'Le contenu du fichier n’est pas une image JPG, PNG, WEBP ou GIF valide.' });
      }
      const filename = `${randomUUID()}.${extension}`;
      const avatarDirectory = getAvatarDirectory();
      await mkdir(avatarDirectory, { recursive: true });
      newAvatarPath = path.join(avatarDirectory, filename);
      await writeFile(newAvatarPath, req.file.buffer, { flag: 'wx' });
      newAvatarUrl = `${getPublicApiOrigin(req)}/uploads/avatars/${filename}`;
    }

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        fullName,
        firstName: firstName || null,
        phone,
        address: address || null,
        ...(newAvatarUrl ? { avatarUrl: newAvatarUrl } : {}),
        ...(removeAvatar ? { avatarUrl: null } : {}),
      },
      include: { vehicles: true },
    });

    if (newAvatarUrl || removeAvatar) {
      try {
        await removeAvatarFile(req.user.avatarUrl);
      } catch (error) {
        console.error('Impossible de supprimer l’ancienne photo de profil:', error);
      }
    }

    const safeUser = { ...updated };
    delete safeUser.passwordHash;
    return res.json({ message: 'Profil enregistré avec succès.', user: safeUser });
  } catch (error) {
    if (newAvatarPath) {
      try {
        await unlink(newAvatarPath);
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') console.error('Impossible de nettoyer la nouvelle photo de profil:', cleanupError);
      }
    }
    if (error.code === 'P2002' && error.meta?.target?.includes('phone')) {
      return res.status(409).json({ message: 'Ce numéro de téléphone est déjà associé à un compte.' });
    }
    console.error('Erreur lors de la mise à jour du profil:', error);
    return res.status(500).json({ message: 'Erreur lors de la mise à jour du profil.' });
  }
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body || {};
  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ message: 'Les trois champs de mot de passe sont obligatoires.' });
  }
  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({ message: 'Le nouveau mot de passe doit contenir 8 à 128 caractères, une minuscule, une majuscule, un chiffre et un symbole.' });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ message: 'La confirmation ne correspond pas au nouveau mot de passe.' });
  }

  try {
    const valid = await bcrypt.compare(currentPassword, req.user.passwordHash);
    if (!valid) return res.status(400).json({ message: 'Ancien mot de passe incorrect.' });

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });
    return res.json({ message: 'Mot de passe modifié avec succès.' });
  } catch (error) {
    console.error('Erreur lors du changement de mot de passe:', error);
    return res.status(500).json({ message: 'Erreur lors du changement de mot de passe.' });
  }
};
