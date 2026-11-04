import type { Request, Response } from 'express';
import type { Database } from '../../db/database';

export class HealthController {
  constructor(private readonly db: Database) {}

  check = async (_req: Request, res: Response): Promise<void> => {
    const db = await this.db.ping();
    res.status(db ? 200 : 503).json({ ok: db, db });
  };
}
