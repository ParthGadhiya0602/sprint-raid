import Fastify from 'fastify';
import { Server } from 'socket.io';
import { sql } from './db/client';
import * as repo from './db/repo';
import { attachRooms } from './realtime/rooms';
import { registerRoutes } from './routes';

export async function buildServer() {
  const app = Fastify();
  app.get('/api/health', async (_req, reply) => {
    try {
      await sql`select 1`;
      return { ok: true, db: true };
    } catch {
      return reply.code(503).send({ ok: false, db: false });
    }
  });
  registerRoutes(app);
  const io = new Server(app.server, { cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3100' } });
  attachRooms(io, { repo, rng: Math.random, now: Date.now });
  return { app, io };
}
