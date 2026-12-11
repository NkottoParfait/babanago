# Babana Go 🚗

Plateforme web de covoiturage local au Cameroun (**React.js + Tailwind CSS**, **Node.js + Express.js**, **PostgreSQL + Prisma ORM**).

## Structure du projet
- `backend/` : API REST Express prête pour PostgreSQL (schéma Prisma inclus, routes sécurisées JWT, rôles Passager / Conducteur / Admin, réservations avec acompte, chat, notations, offres VIP/Premium, signalements).
- `frontend/` : Application React (Vite) respectant strictement le Design System Babana Go (`DESIGN.md`), page d'accueil fidèle à la maquette validée, thème Clair / Sombre dynamique et pages complètes adaptées.
- `design/` : `DESIGN.md`, `logo.svg` et maquette de référence.

## Démarrage rapide
### Backend
```bash
cd backend
npm install
cp .env.example .env
npx prisma generate
# npx prisma migrate dev --name init   (après configuration de DATABASE_URL PostgreSQL)
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```




J’ai identifié le processus et arrêté l’ancien serveur. Le backend a ensuite redémarré normalement :

```text
✅ Connexion réussie : backend Express connecté à MySQL (base babana_go).
🚀 Backend démarré sur http://localhost:5000
```

À l’avenir, si cette erreur revient :

```bash
sudo fuser -k 5000/tcp
cd backend
npm run dev
```

## Compte administrateur
Créer ou mettre à jour le compte administrateur dans MySQL :
```bash
cd backend
npm run create:admin
```

Identifiants par défaut :
- E-mail : `admin@babanago.cm`
- Mot de passe : `Admin@2026`

Ouvrez ensuite `http://localhost:5173/admin-login`. Cette page est réservée aux administrateurs.
# babanago
