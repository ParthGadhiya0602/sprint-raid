import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../shared/http-errors';

/** Last stop for every error passed to next(err). */
export class ErrorMiddleware {
  notFound = (_req: Request, res: Response): void => {
    res.status(404).json({ error: 'Not found' });
  };

  handle = (err: Error & { status?: number }, req: Request, res: Response, _next: NextFunction): void => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    // body-parser errors (bad JSON, payload too large) carry a 4xx status.
    if (err.status && err.status < 500) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    console.error(`[${req.method} ${req.originalUrl}]`, err);
    res.status(500).json({ error: 'Something went wrong' });
  };
}
