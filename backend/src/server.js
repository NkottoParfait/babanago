import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'node:path';
import apiRoutes from './routes/api.routes.js';
import prisma from './config/db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const avatarDirectory = path.resolve(
  process.env.AVATAR_UPLOAD_DIR || path.join(process.cwd(), 'uploads', 'avatars')
);

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
app.use('/uploads/avatars', express.static(avatarDirectory, { maxAge: '1y', immutable: true }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const allowedLocal = /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}(?:\.\d{1,3}){2}|192\.168\.\d{1,3}(?:\.\d{1,3})?|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}(?:\.\d{1,3})?)(:\d+)?$/;
      const configuredOrigins = (process.env.FRONTEND_URL || '')
        .split(',')
        .map((value) => value.trim().replace(/\/$/, ''))
        .filter(Boolean);
      const vercelPreview = /^https:\/\/[^.]+\.vercel\.app$/;
      if (allowedLocal.test(origin) || configuredOrigins.includes(origin.replace(/\/$/, '')) || vercelPreview.test(origin)) {
        return callback(null, true);
      }
      callback(new Error('Origine non autorisée par CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { message: 'Trop de requêtes, veuillez réessayer plus tard.' },
});
app.use('/api', limiter);

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$connect();
    res.json({ status: 'ok', service: 'Babana Go API (PostgreSQL/Prisma)' });
  } catch (error) {
    console.error('Erreur de connexion à la base de données:', error);
    res.status(500).json({ message: 'Erreur interne du serveur.' });
  }
});

app.use('/api', apiRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Erreur interne du serveur.' });
});

async function startServer() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('✅ Connexion réussie : backend Express connecté à PostgreSQL (base babana_go).');
  } catch (error) {
    console.error('❌ Connexion PostgreSQL impossible :', error.message);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Backend démarré sur http://0.0.0.0:${PORT}`);
  });

  server.on('error', (error) => {
    console.error(`❌ Impossible de démarrer le backend sur le port ${PORT}:`, error.message);
  });
}

startServer();
