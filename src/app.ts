// -------------------------------------------------
// Express application factory.
//
// Creates and configures the Express app with:
// - Security headers (Helmet)
// - CORS
// - JSON body parsing
// - Request ID middleware
// - Logging middleware
// - API routes
// - Swagger UI
// - Health check endpoint
// - Centralized error handling (last)
//
// Separated from server.ts for testability —
// tests import the app without starting the HTTP server.
// -------------------------------------------------

import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';

import { createRouter } from './routes';
import { requestIdMiddleware, loggingMiddleware, errorMiddleware } from './middleware';
import { QuoteController } from './controllers/quote.controller';
import { QuoteService } from './services/quote.service';
import { FastApiService } from './services/fastapi.service';
import { QuoteRepository } from './repositories/quote.repository';
import { AnalysisRepository } from './repositories/analysis.repository';
import { prisma, fastApiClient, env } from './config';
import { APP_CONSTANTS } from './constants';
import { swaggerSpec } from './docs/swagger';

export function createApp(): Application {
  const app = express();

  // ---- Security ----
  app.use(helmet());
  app.use(cors());

  // ---- Body parsing ----
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // ---- Request ID (must come before logging) ----
  app.use(requestIdMiddleware);

  // ---- Logging ----
  app.use(loggingMiddleware);

  // ---- Swagger UI ----
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'Quote Analysis API Docs',
    customCss: '.swagger-ui .topbar { display: none }',
  }));

  // ---- Health check ----
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: env.NODE_ENV,
    });
  });

  // ---- Dependency Injection ----
  // Wire up the dependency graph manually.
  // In a larger project, use a DI container (e.g., tsyringe, inversify).
  const quoteRepository = new QuoteRepository(prisma);
  const analysisRepository = new AnalysisRepository(prisma);
  const fastApiService = new FastApiService(fastApiClient, env.FASTAPI_RETRY_ATTEMPTS);
  const quoteService = new QuoteService(quoteRepository, analysisRepository, fastApiService);
  const quoteController = new QuoteController(quoteService);

  // ---- API Routes ----
  const router = createRouter(quoteController);
  app.use(APP_CONSTANTS.API_PREFIX, router);

  // ---- 404 fallback ----
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: `Route not found: ${_req.method} ${_req.originalUrl}`,
      },
      timestamp: new Date().toISOString(),
    });
  });

  // ---- Centralized error handling (MUST be last) ----
  app.use(errorMiddleware);

  return app;
}
