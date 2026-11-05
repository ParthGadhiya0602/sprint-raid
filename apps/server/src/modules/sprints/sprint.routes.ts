import { Router } from 'express';
import type { TeamAccessMiddleware } from '../../middleware/team-access.middleware';
import type { SprintController } from './sprint.controller';

/** Mounted at /api/teams/:teamId/sprints. Facilitator only. */
export class SprintRoutes {
  readonly router = Router({ mergeParams: true });

  constructor(controller: SprintController, access: TeamAccessMiddleware) {
    this.router.use(access.loadTeam, access.requireFacilitator);
    this.router.get('/', controller.list);
    this.router.post('/', controller.create);
    this.router.get('/:sprintId', controller.detail);
    this.router.post('/:sprintId/stories/:storyId/done', controller.setDone);
    this.router.post('/:sprintId/jira-sync', controller.jiraSync);
    this.router.post('/:sprintId/retro', controller.startRetro);
  }
}
