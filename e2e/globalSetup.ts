import { execSync } from 'node:child_process';
import path from 'node:path';

const DATABASE_URL = 'postgresql://ticket:ticket@localhost:5432/ticket_e2e';
const ADMIN_URL = 'postgresql://ticket:ticket@localhost:5432/postgres';
const backend = path.resolve(__dirname, '../backend');

const run = (command: string, cwd = backend) =>
  execSync(command, { cwd, stdio: 'pipe', env: { ...process.env, DATABASE_URL, JWT_SECRET: 'e2e-secret' } }).toString();

export default async function globalSetup() {
  const exists = run(`psql "${ADMIN_URL}" -tAc "SELECT 1 FROM pg_database WHERE datname='ticket_e2e'"`).trim();
  if (exists !== '1') run(`psql "${ADMIN_URL}" -c "CREATE DATABASE ticket_e2e"`);
  run('npx prisma migrate deploy');
  run(`psql "${DATABASE_URL}" -c 'TRUNCATE "Booking","Event","User" RESTART IDENTITY CASCADE'`);
  run('npm run seed');
}
