import { createServer } from 'node:http';
import express, { type NextFunction, type Request, type Response } from 'express';
import { Server } from 'socket.io';
import { sql } from './db/client';
import * as repo from './db/repo';
import { attachRooms } from './realtime/rooms';
import { apiRouter } from './routes';

export function buildServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', async (_req, res) => {
    try {
      await sql`select 1`;
      res.json({ ok: true, db: true });
    } catch {
      res.status(503).json({ ok: false, db: false });
    }
  });
  app.use('/api', apiRouter());

  // Express 5 forwards rejected async handlers here.
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    if (err.status && err.status < 500) return void res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });

  const server = createServer(app);
  const io = new Server(server, { cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3100' } });
  attachRooms(io, { repo, rng: Math.random, now: Date.now });
  return { app, server, io };
}
