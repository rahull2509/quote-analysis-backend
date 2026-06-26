// -------------------------------------------------
// Wraps async route handlers to catch rejected promises.
// Without this, every controller method would need try/catch.
// Express 5 does this natively, but Express 4 does not.
// -------------------------------------------------

import { Request, Response, NextFunction, RequestHandler } from 'express';

type AsyncRequestHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

export const asyncHandler = (fn: AsyncRequestHandler): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
