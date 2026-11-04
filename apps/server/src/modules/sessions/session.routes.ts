import { Router } from 'express';
import { loadTeam, requireFacilitator } from '../../middleware/team-access';
import * as sessionController from './session.controller';

/** Mounted at /teams/:teamId/sessions. Facilitator only. */
export const teamSessionRoutes = Router({ mergeParams: true });
teamSessionRoutes.post('/', loadTeam, requireFacilitator, sessionController.create);

/** Mounted at /sessions. Public. */
export const sessionRoutes = Router();
sessionRoutes.get('/:code', sessionController.getByCode);
