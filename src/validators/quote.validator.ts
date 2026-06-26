// -------------------------------------------------
// Zod validation schemas for Quote endpoints.
// Each schema is exported both as a Zod object (for .parse())
// and as a TypeScript type (via z.infer) for compile-time safety.
// -------------------------------------------------

import { z } from 'zod';
import { QuoteStatus } from '../types';

// ---- Create Quote ----
export const createQuoteSchema = z.object({
  customer: z
    .string({
      required_error: 'Customer is required',
      invalid_type_error: 'Customer must be a string',
    })
    .trim()
    .min(1, 'Customer cannot be empty')
    .max(255, 'Customer must be at most 255 characters'),

  project: z
    .string({
      required_error: 'Project is required',
      invalid_type_error: 'Project must be a string',
    })
    .trim()
    .min(1, 'Project cannot be empty')
    .max(255, 'Project must be at most 255 characters'),

  estimatedValue: z
    .number({
      required_error: 'Estimated value is required',
      invalid_type_error: 'Estimated value must be a number',
    })
    .positive('Estimated value must be greater than 0')
    .finite('Estimated value must be a finite number'),
});

export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;

// ---- Update Status ----
export const updateStatusSchema = z.object({
  status: z.nativeEnum(QuoteStatus, {
    errorMap: () => ({
      message: `Status must be one of: ${Object.values(QuoteStatus).join(', ')}`,
    }),
  }),
});

export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;

// ---- Query Params (Pagination + Search) ----
export const listQuotesQuerySchema = z.object({
  page: z.coerce
    .number()
    .int('Page must be an integer')
    .positive('Page must be positive')
    .default(1),

  limit: z.coerce
    .number()
    .int('Limit must be an integer')
    .positive('Limit must be positive')
    .max(100, 'Limit cannot exceed 100')
    .default(10),

  search: z.string().trim().optional(),

  status: z
    .nativeEnum(QuoteStatus, {
      errorMap: () => ({
        message: `Status filter must be one of: ${Object.values(QuoteStatus).join(', ')}`,
      }),
    })
    .optional(),

  sortBy: z.enum(['createdAt', 'estimatedValue', 'customer', 'project']).default('createdAt'),

  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type ListQuotesQuery = z.infer<typeof listQuotesQuerySchema>;

// ---- Path Params ----
export const quoteIdParamSchema = z.object({
  id: z.string().uuid('Invalid quote ID format'),
});

export type QuoteIdParam = z.infer<typeof quoteIdParamSchema>;
