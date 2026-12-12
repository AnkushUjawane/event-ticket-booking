import { prisma } from '../src/db';

export const resetDb = async () => {
  await prisma.$executeRawUnsafe('TRUNCATE "Booking","Event","User" RESTART IDENTITY CASCADE');
};
