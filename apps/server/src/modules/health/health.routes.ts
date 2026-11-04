import { Router } from 'express';
import type { HealthController } from './health.controller';

/** Mounted at /api/health. */
export class HealthRoutes {
  readonly router = Router();

  constructor(controller: HealthController) {
    this.router.get('/', controller.check);
  }
}
