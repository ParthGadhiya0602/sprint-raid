import { Router } from 'express';
import type { TeamAccessMiddleware } from '../../middleware/team-access.middleware';
import type { TeamController } from './team.controller';

/** Mounted at /api/teams. */
export class TeamRoutes {
  readonly router = Router();

  constructor(controller: TeamController, access: TeamAccessMiddleware) {
    this.router.post('/', controller.create);
    this.router.get('/:teamId', access.loadTeam, controller.get);
  }
}
