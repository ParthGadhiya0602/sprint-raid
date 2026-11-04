import { Router } from 'express';
import type { TeamAccessMiddleware } from '../../middleware/team-access.middleware';
import type { SessionController } from './session.controller';

/** Mounted at /api/teams/:teamId/sessions. Facilitator only. */
export class TeamSessionRoutes {
  readonly router = Router({ mergeParams: true });

  constructor(controller: SessionController, access: TeamAccessMiddleware) {
    this.router.post('/', access.loadTeam, access.requireFacilitator, controller.create);
  }
}

/** Mounted at /api/sessions. Public. */
export class SessionRoutes {
  readonly router = Router();

  constructor(controller: SessionController) {
    this.router.get('/:code', controller.getByCode);
  }
}
