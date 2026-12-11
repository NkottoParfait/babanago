# Déploiement Babana Go

## Services

- Frontend: Vercel
- Backend: Render
- Base de données: Neon PostgreSQL

## Base de données Neon

1. Créez un projet PostgreSQL sur https://neon.tech
2. Copiez la chaîne de connexion avec SSL.
3. Configurez `DATABASE_URL` dans Render.
4. Lancez les migrations automatiquement via Render ou manuellement:

```bash
cd backend
DATABASE_URL="votre_url_neon" npx prisma migrate deploy
DATABASE_URL="votre_url_neon" npm run create:admin
```

## Render

Importez le dépôt GitHub puis utilisez Blueprint avec `render.yaml`.

Variables nécessaires:

- `DATABASE_URL`
- `FRONTEND_URL=https://votre-projet.vercel.app`
- `JWT_SECRET`
- `JWT_EXPIRES_IN=7d`
- `NODE_ENV=production`

URL de vérification:

```text
https://votre-api.onrender.com/api/health
```

## Vercel

Root Directory:

```text
frontend
```

Variable:

```text
VITE_API_URL=https://votre-api.onrender.com/api
```

Build Command:

```bash
npm run build
```

Output Directory:

```text
dist
```

## GitHub

N'utilisez jamais les fichiers `.env` contenant des secrets dans un commit.
