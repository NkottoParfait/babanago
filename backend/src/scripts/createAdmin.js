import bcrypt from 'bcryptjs';
import prisma from '../config/db.js';

const email = (process.env.ADMIN_EMAIL || 'admin@babanago.cm').toLowerCase();
const password = process.env.ADMIN_PASSWORD || 'Admin@2026';
const fullName = process.env.ADMIN_NAME || 'Administrateur Babana Go';
const phone = process.env.ADMIN_PHONE || '+237600000000';

const passwordHash = await bcrypt.hash(password, 10);

const admin = await prisma.user.upsert({
  where: { email },
  update: {
    fullName,
    phone,
    passwordHash,
    role: 'ADMIN',
    driverStatus: 'NONE',
    accountStatus: 'ACTIVE',
  },
  create: {
    fullName,
    email,
    phone,
    passwordHash,
    role: 'ADMIN',
    driverStatus: 'NONE',
    accountStatus: 'ACTIVE',
  },
});

console.log('✅ Compte administrateur prêt');
console.log(`E-mail : ${email}`);
console.log(`Mot de passe : ${password}`);
console.log(`ID : ${admin.id}`);

await prisma.$disconnect();
