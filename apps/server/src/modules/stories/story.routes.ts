import { Router } from 'express';
import type { TeamAccessMiddleware } from '../../middleware/team-access.middleware';
import type { StoryController } from './story.controller';

/** Mounted at /api/teams/:teamId/stories. Facilitator only. */
export class StoryRoutes {
  readonly router = Router({ mergeParams: true });

  constructor(controller: StoryController, access: TeamAccessMiddleware) {
    this.router.use(access.loadTeam, access.requireFacilitator);
    this.router.get('/', controller.list);
    this.router.post('/import', controller.importCsv);
    this.router.post('/import-jira', controller.importJira);
    this.router.post('/order', controller.reorder);
    this.router.get('/export.csv', controller.exportCsv);
  }
}
