// -------------------------------------------------
// Zod validator unit tests.
//
// Verifies that schemas correctly accept valid input
// and reject invalid input with proper error messages.
// -------------------------------------------------

import {
  createQuoteSchema,
  updateStatusSchema,
  listQuotesQuerySchema,
  quoteIdParamSchema,
} from '../../../src/validators/quote.validator';
import { QuoteStatus } from '../../../src/types';

describe('Quote Validators', () => {
  // ---- createQuoteSchema ----
  describe('createQuoteSchema', () => {
    it('should accept valid input', () => {
      const input = {
        customer: 'Acme Corp',
        project: 'Cloud Migration',
        estimatedValue: 150000,
      };

      const result = createQuoteSchema.safeParse(input);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.customer).toBe('Acme Corp');
        expect(result.data.estimatedValue).toBe(150000);
      }
    });

    it('should reject empty customer', () => {
      const input = { customer: '', project: 'Test', estimatedValue: 100 };
      const result = createQuoteSchema.safeParse(input);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toContain('empty');
      }
    });

    it('should reject missing customer', () => {
      const input = { project: 'Test', estimatedValue: 100 };
      const result = createQuoteSchema.safeParse(input);

      expect(result.success).toBe(false);
    });

    it('should reject missing project', () => {
      const input = { customer: 'Acme', estimatedValue: 100 };
      const result = createQuoteSchema.safeParse(input);

      expect(result.success).toBe(false);
    });

    it('should reject estimatedValue of 0', () => {
      const input = { customer: 'Acme', project: 'Test', estimatedValue: 0 };
      const result = createQuoteSchema.safeParse(input);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toContain('greater than 0');
      }
    });

    it('should reject negative estimatedValue', () => {
      const input = { customer: 'Acme', project: 'Test', estimatedValue: -500 };
      const result = createQuoteSchema.safeParse(input);

      expect(result.success).toBe(false);
    });

    it('should reject non-number estimatedValue', () => {
      const input = { customer: 'Acme', project: 'Test', estimatedValue: 'not a number' };
      const result = createQuoteSchema.safeParse(input);

      expect(result.success).toBe(false);
    });

    it('should trim whitespace from customer and project', () => {
      const input = {
        customer: '  Acme Corp  ',
        project: '  Migration  ',
        estimatedValue: 100,
      };

      const result = createQuoteSchema.safeParse(input);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.customer).toBe('Acme Corp');
        expect(result.data.project).toBe('Migration');
      }
    });
  });

  // ---- updateStatusSchema ----
  describe('updateStatusSchema', () => {
    it('should accept valid status values', () => {
      Object.values(QuoteStatus).forEach((status) => {
        const result = updateStatusSchema.safeParse({ status });
        expect(result.success).toBe(true);
      });
    });

    it('should reject invalid status value', () => {
      const result = updateStatusSchema.safeParse({ status: 'INVALID_STATUS' });
      expect(result.success).toBe(false);
    });

    it('should reject missing status', () => {
      const result = updateStatusSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  // ---- listQuotesQuerySchema ----
  describe('listQuotesQuerySchema', () => {
    it('should apply defaults when no params provided', () => {
      const result = listQuotesQuerySchema.safeParse({});

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(10);
        expect(result.data.sortBy).toBe('createdAt');
        expect(result.data.sortOrder).toBe('desc');
      }
    });

    it('should coerce string numbers from query params', () => {
      const result = listQuotesQuerySchema.safeParse({ page: '2', limit: '25' });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(2);
        expect(result.data.limit).toBe(25);
      }
    });

    it('should reject limit greater than 100', () => {
      const result = listQuotesQuerySchema.safeParse({ limit: '150' });
      expect(result.success).toBe(false);
    });

    it('should reject negative page', () => {
      const result = listQuotesQuerySchema.safeParse({ page: '-1' });
      expect(result.success).toBe(false);
    });

    it('should accept optional search param', () => {
      const result = listQuotesQuerySchema.safeParse({ search: 'Acme' });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.search).toBe('Acme');
      }
    });

    it('should accept valid status filter', () => {
      const result = listQuotesQuerySchema.safeParse({ status: 'DRAFT' });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe('DRAFT');
      }
    });

    it('should reject invalid status filter', () => {
      const result = listQuotesQuerySchema.safeParse({ status: 'INVALID' });
      expect(result.success).toBe(false);
    });
  });

  // ---- quoteIdParamSchema ----
  describe('quoteIdParamSchema', () => {
    it('should accept valid UUID', () => {
      const result = quoteIdParamSchema.safeParse({
        id: '550e8400-e29b-41d4-a716-446655440000',
      });

      expect(result.success).toBe(true);
    });

    it('should reject non-UUID string', () => {
      const result = quoteIdParamSchema.safeParse({ id: 'not-a-uuid' });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toContain('Invalid quote ID');
      }
    });

    it('should reject empty string', () => {
      const result = quoteIdParamSchema.safeParse({ id: '' });
      expect(result.success).toBe(false);
    });
  });
});
