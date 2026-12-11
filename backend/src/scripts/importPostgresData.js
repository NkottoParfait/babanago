import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const sourceUrl = process.env.POSTGRES_SOURCE_URL;
if (!sourceUrl) {
  throw new Error('POSTGRES_SOURCE_URL doit indiquer la base PostgreSQL à importer.');
}

const { PrismaClient } = await import('@prisma/client');
const prisma = new PrismaClient();
const source = new pg.Client({ connectionString: sourceUrl });
let sourceConnected = false;

const tables = [
  ['User', 'user'],
  ['Vehicle', 'vehicle'],
  ['Trip', 'trip'],
  ['Booking', 'booking'],
  ['Message', 'message'],
  ['Review', 'review'],
  ['Report', 'report'],
];

async function importData() {
  await source.connect();
  sourceConnected = true;

  const targetCounts = await Promise.all(
    tables.map(([, delegate]) => prisma[delegate].count())
  );
  if (targetCounts.some((count) => count > 0)) {
    throw new Error('La base MySQL cible doit être vide avant l’import.');
  }

  const sourceRows = new Map();
  for (const [table] of tables) {
    const result = await source.query(`SELECT * FROM "${table}"`);
    sourceRows.set(table, result.rows);
  }

  await prisma.$transaction(async (transaction) => {
    for (const [table, delegate] of tables) {
      const rows = sourceRows.get(table);
      for (let offset = 0; offset < rows.length; offset += 250) {
        await transaction[delegate].createMany({
          data: rows.slice(offset, offset + 250),
        });
      }
    }
  });

  for (const [table, delegate] of tables) {
    console.log(`Import terminé : ${table} (${await prisma[delegate].count()} enregistrements).`);
  }
}

try {
  await importData();
} finally {
  try {
    if (sourceConnected) await source.end();
  } finally {
    await prisma.$disconnect();
  }
}
