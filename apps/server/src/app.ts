import Fastify from 'fastify';
import { Server } from 'socket.io';
import { sql } from './db/client';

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
  const io = new Server(app.server, { cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3100' } });
  return { app, io };
}
