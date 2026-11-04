import { Router } from 'express';
import { sql } from '../../db/client';

export const healthRoutes = Router();
healthRoutes.get('/', async (_req, res) => {
  try {
    await sql`select 1`;
    res.json({ ok: true, db: true });
  } catch {
    res.status(503).json({ ok: false, db: false });
  }
});
