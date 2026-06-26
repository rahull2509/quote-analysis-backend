// -------------------------------------------------
// Prisma client singleton.
// Prevents multiple PrismaClient instances in development (hot-reload).
// -------------------------------------------------

import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: [
      { emit: 'event', level: 'query' },
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'warn' },
    ],
  });

// Log Prisma queries in development
prisma.$on('query' as never, (e: { query: string; duration: number }) => {
  logger.debug('Prisma query', {
    query: e.query,
    duration: `${e.duration}ms`,
  });
});

prisma.$on('error' as never, (e: { message: string }) => {
  logger.error('Prisma error', { message: e.message });
});

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
