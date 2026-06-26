// -------------------------------------------------
// Route aggregator.
// Mounts all route modules under the API prefix.
// -------------------------------------------------

import { Router } from 'express';
import { createQuoteRoutes } from './quote.routes';
import { QuoteController } from '../controllers/quote.controller';

export function createRouter(quoteController: QuoteController): Router {
  const router = Router();

  router.use('/quotes', createQuoteRoutes(quoteController));

  return router;
}
