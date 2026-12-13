import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db';
import { resolveSeedCredentials, type Credentials } from '../src/shared/seedCredentials';

const DAY_MS = 86400000;

const startingIn = (days: number, hour: number) => {
  const date = new Date(Date.now() + days * DAY_MS);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const events = [
  {
    code: 'CON-001',
    name: 'Midnight Echoes Live',
    venue: 'Skyline Arena, Mumbai',
    category: 'concert',
    days: 5,
    hour: 20,
    price: 1800,
    seatsAvailable: 120,
  },
  {
    code: 'CON-002',
    name: 'Indie Sunset Sessions',
    venue: 'Lakeside Amphitheatre, Pune',
    category: 'concert',
    days: 12,
    hour: 18,
    price: 950,
    seatsAvailable: 60,
  },
  {
    code: 'CNF-001',
    name: 'DevSummit India 2027',
    venue: 'Convention Centre, Bengaluru',
    category: 'conference',
    days: 21,
    hour: 9,
    price: 4500,
    seatsAvailable: 300,
  },
  {
    code: 'CNF-002',
    name: 'AI and Cloud Builders Day',
    venue: 'Tech Park Hall, Nagpur',
    category: 'conference',
    days: 30,
    hour: 10,
    price: 2500,
    seatsAvailable: 150,
  },
  {
    code: 'SPT-001',
    name: 'City Derby: Nagpur FC vs Pune United',
    venue: 'Vidarbha Stadium, Nagpur',
    category: 'sports',
    days: 8,
    hour: 19,
    price: 600,
    seatsAvailable: 500,
  },
  {
    code: 'SPT-002',
    name: 'Charity Marathon 10K',
    venue: 'Futala Lake, Nagpur',
    category: 'sports',
    days: 16,
    hour: 6,
    price: 300,
    seatsAvailable: 2,
  },
  {
    code: 'THR-001',
    name: 'The Last Monsoon',
    venue: 'Kalidas Theatre, Nagpur',
    category: 'theatre',
    days: 10,
    hour: 19,
    price: 750,
    seatsAvailable: 80,
  },
  {
    code: 'THR-002',
    name: 'Shakespeare in the Park',
    venue: 'Maharaj Bagh, Nagpur',
    category: 'theatre',
    days: 24,
    hour: 17,
    price: 400,
    seatsAvailable: 100,
  },
];

async function upsertAccount(name: string, credentials: Credentials, role: 'USER' | 'ADMIN') {
  const passwordHash = await bcrypt.hash(credentials.password, 10);
  await prisma.user.upsert({
    where: { email: credentials.email },
    update: { role, passwordHash },
    create: { name, email: credentials.email, passwordHash, role },
  });
}

async function main() {
  const { admin, user } = resolveSeedCredentials(process.env);

  await upsertAccount('Admin', admin, 'ADMIN');
  if (user) await upsertAccount('Demo User', user, 'USER');

  for (const { days, hour, ...event } of events) {
    await prisma.event.upsert({
      where: { code: event.code },
      update: { startsAt: startingIn(days, hour) },
      create: { ...event, startsAt: startingIn(days, hour) },
    });
  }

  console.log(`Seeded ${events.length} events, admin ${admin.email}${user ? ` and user ${user.email}` : ''}`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
