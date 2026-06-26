// -------------------------------------------------
// Request ID middleware.
// Generates a UUID v4 for every incoming request and attaches it to:
// 1. req object (for downstream handlers)
// 2. Response header X-Request-Id (for client correlation)
//
// Uses AsyncLocalStorage so the logger can access the request ID
// from anywhere in the call stack without passing it explicitly.
// -------------------------------------------------

import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AsyncLocalStorage } from 'async_hooks';
import { APP_CONSTANTS } from '../constants';

// AsyncLocalStorage instance for request-scoped context
export const requestContext = new AsyncLocalStorage<Map<string, string>>();

// Extend Express Request to include requestId
declare global {
  namespace Express {
    interface Request {
      requestId: string;
    }
  }
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Use client-provided request ID or generate a new one
  const requestId = (req.headers[APP_CONSTANTS.REQUEST_ID_HEADER.toLowerCase()] as string) || uuidv4();

  req.requestId = requestId;
  res.setHeader(APP_CONSTANTS.REQUEST_ID_HEADER, requestId);

  // Run the rest of the request inside AsyncLocalStorage context
  const store = new Map<string, string>();
  store.set('requestId', requestId);

  requestContext.run(store, () => {
    next();
  });
}

// Helper to get request ID from anywhere in the async call stack
export function getRequestId(): string | undefined {
  return requestContext.getStore()?.get('requestId');
}
