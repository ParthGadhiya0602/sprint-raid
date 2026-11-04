import { Router } from 'express';
import { loadTeam, requireFacilitator } from '../../middleware/team-access';
import * as storyController from './story.controller';

/** Mounted at /teams/:teamId/stories. Facilitator only. */
export const storyRoutes = Router({ mergeParams: true });
storyRoutes.use(loadTeam, requireFacilitator);
storyRoutes.get('/', storyController.list);
storyRoutes.post('/import', storyController.importCsv);
