import { Router } from 'express';
import { loadTeam } from '../../middleware/team-access';
import * as rosterController from './roster.controller';

/** Mounted at /teams/:teamId/roster. Public: players pick or add their own name. */
export const rosterRoutes = Router({ mergeParams: true });
rosterRoutes.use(loadTeam);
rosterRoutes.get('/', rosterController.list);
rosterRoutes.post('/', rosterController.add);
