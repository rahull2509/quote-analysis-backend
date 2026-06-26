// -------------------------------------------------
// Server bootstrap.
// Starts the HTTP server and handles graceful shutdown.
//
// Graceful shutdown:
// 1. Stop accepting new connections
// 2. Wait for in-flight requests to complete
// 3. Disconnect Prisma
// 4. Exit cleanly
// -------------------------------------------------

import { createApp } from './app';
import { env, logger, prisma } from './config';

async function main(): Promise<void> {
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    logger.info(`🚀 Server running on port ${env.PORT}`, {
      port: env.PORT,
      environment: env.NODE_ENV,
      swagger: `http://localhost:${env.PORT}/api-docs`,
      health: `http://localhost:${env.PORT}/health`,
      api: `http://localhost:${env.PORT}${'/api/v1'}`,
    });
  });

  // ---- Graceful Shutdown ----
  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`${signal} received. Starting graceful shutdown...`);

    server.close(async () => {
      logger.info('HTTP server closed');

      try {
        await prisma.$disconnect();
        logger.info('Database connection closed');
      } catch (error) {
        logger.error('Error during database disconnect', { error });
      }

      process.exit(0);
    });

    // Force exit if graceful shutdown takes too long
    setTimeout(() => {
      logger.error('Graceful shutdown timed out. Forcing exit.');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  // ---- Unhandled errors ----
  process.on('unhandledRejection', (reason: unknown) => {
    logger.error('Unhandled rejection', { reason });
  });

  process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught exception', { error: error.message, stack: error.stack });
    process.exit(1);
  });
}

main().catch((error) => {
  logger.error('Failed to start server', { error });
  process.exit(1);
});
