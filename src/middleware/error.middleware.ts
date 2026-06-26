// -------------------------------------------------
// Centralized error handling middleware.
// This is the LAST middleware in the Express pipeline.
//
// Handles:
// - AppError subclasses (operational errors)
// - Zod validation errors
// - Prisma known errors (constraint violations, not found)
// - Unexpected exceptions (non-operational — logs full stack)
// -------------------------------------------------

import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/errors';
import { logger } from '../config/logger';
import { HTTP_STATUS } from '../constants';
import { ErrorResponse } from '../types';

export function errorMiddleware(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = req.requestId;

  // ---- AppError (our custom hierarchy) ----
  if (err instanceof AppError) {
    logger.warn('Operational error', {
      requestId,
      code: err.code,
      message: err.message,
      statusCode: err.statusCode,
      stack: err.stack,
    });

    const response: ErrorResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
      requestId,
      timestamp: new Date().toISOString(),
    };

    res.status(err.statusCode).json(response);
    return;
  }

  // ---- Zod Validation Errors ----
  if (err instanceof ZodError) {
    const formattedErrors = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));

    logger.warn('Validation error', {
      requestId,
      errors: formattedErrors,
    });

    const response: ErrorResponse = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: formattedErrors,
      },
      requestId,
      timestamp: new Date().toISOString(),
    };

    res.status(HTTP_STATUS.UNPROCESSABLE_ENTITY).json(response);
    return;
  }

  // ---- Prisma Errors ----
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const prismaResponse = handlePrismaError(err, requestId);
    res.status(prismaResponse.statusCode).json(prismaResponse.body);
    return;
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    logger.error('Prisma validation error', {
      requestId,
      message: err.message,
    });

    const response: ErrorResponse = {
      success: false,
      error: {
        code: 'DATABASE_VALIDATION_ERROR',
        message: 'Invalid database query',
      },
      requestId,
      timestamp: new Date().toISOString(),
    };

    res.status(HTTP_STATUS.BAD_REQUEST).json(response);
    return;
  }

  // ---- Unexpected / Non-operational errors ----
  logger.error('Unexpected error', {
    requestId,
    name: err.name,
    message: err.message,
    stack: err.stack,
  });

  const response: ErrorResponse = {
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred. Please try again later.',
    },
    requestId,
    timestamp: new Date().toISOString(),
  };

  res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(response);
}

// ---- Prisma error mapping ----
function handlePrismaError(
  err: Prisma.PrismaClientKnownRequestError,
  requestId: string | undefined,
): { statusCode: number; body: ErrorResponse } {
  let statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let code = 'DATABASE_ERROR';
  let message = 'A database error occurred';

  switch (err.code) {
    case 'P2002':
      statusCode = HTTP_STATUS.CONFLICT;
      code = 'DUPLICATE_ENTRY';
      message = `A record with this value already exists (${(err.meta?.target as string[])?.join(', ') || 'unknown field'})`;
      break;
    case 'P2025':
      statusCode = HTTP_STATUS.NOT_FOUND;
      code = 'NOT_FOUND';
      message = 'The requested record was not found';
      break;
    case 'P2003':
      statusCode = HTTP_STATUS.BAD_REQUEST;
      code = 'FOREIGN_KEY_VIOLATION';
      message = 'Referenced record does not exist';
      break;
    default:
      logger.error('Unhandled Prisma error', {
        requestId,
        code: err.code,
        message: err.message,
        meta: err.meta,
      });
  }

  return {
    statusCode,
    body: {
      success: false,
      error: { code, message },
      requestId,
      timestamp: new Date().toISOString(),
    },
  };
}
