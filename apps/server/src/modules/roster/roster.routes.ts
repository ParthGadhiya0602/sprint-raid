import { Router } from 'express';
import type { TeamAccessMiddleware } from '../../middleware/team-access.middleware';
import type { RosterController } from './roster.controller';

/** Mounted at /api/teams/:teamId/roster. Public: players pick or add their own name. */
export class RosterRoutes {
  readonly router = Router({ mergeParams: true });

  constructor(controller: RosterController, access: TeamAccessMiddleware) {
    this.router.use(access.loadTeam);
    this.router.get('/', controller.list);
    this.router.post('/', controller.add);
  }
}
