import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../shared/http-errors';

/** Express 5 forwards rejected async handlers here. */
export function errorHandler(err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) return void res.status(err.status).json({ error: err.message });
  // body-parser errors (bad JSON, too large) carry a 4xx status.
  if (err.status && err.status < 500) return void res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: 'Not found' });
}
