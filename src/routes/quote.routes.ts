// -------------------------------------------------
// Quote routes.
// Connects HTTP methods/paths to controller methods
// with validation middleware in between.
// -------------------------------------------------

import { Router } from 'express';
import { QuoteController } from '../controllers/quote.controller';
import { validate } from '../validators/common.validator';
import {
  createQuoteSchema,
  updateStatusSchema,
  listQuotesQuerySchema,
  quoteIdParamSchema,
} from '../validators/quote.validator';
import { asyncHandler } from '../utils/async-handler';

export function createQuoteRoutes(controller: QuoteController): Router {
  const router = Router();

  // GET /quotes — list with pagination, search, filtering
  router.get(
    '/',
    validate(listQuotesQuerySchema, 'query'),
    asyncHandler(controller.listQuotes),
  );

  // GET /quotes/:id — get by ID
  router.get(
    '/:id',
    validate(quoteIdParamSchema, 'params'),
    asyncHandler(controller.getQuoteById),
  );

  // POST /quotes — create
  router.post(
    '/',
    validate(createQuoteSchema, 'body'),
    asyncHandler(controller.createQuote),
  );

  // POST /quotes/:id/analyze — trigger analysis
  router.post(
    '/:id/analyze',
    validate(quoteIdParamSchema, 'params'),
    asyncHandler(controller.analyzeQuote),
  );

  // PATCH /quotes/:id/status — update status
  router.patch(
    '/:id/status',
    validate(quoteIdParamSchema, 'params'),
    validate(updateStatusSchema, 'body'),
    asyncHandler(controller.updateQuoteStatus),
  );

  return router;
}
