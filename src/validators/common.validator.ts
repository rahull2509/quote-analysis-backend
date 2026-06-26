// -------------------------------------------------
// Generic validation middleware factory.
// Validates req.body, req.query, or req.params against a Zod schema.
// On failure, throws a ValidationError caught by the error middleware.
// -------------------------------------------------

import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../utils/errors';

type RequestProperty = 'body' | 'query' | 'params';

export function validate(schema: ZodSchema, property: RequestProperty = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[property]);
      // Replace with parsed (coerced + defaulted) values
      req[property] = parsed;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const formattedErrors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        throw new ValidationError('Validation failed', formattedErrors);
      }
      next(error);
    }
  };
}
