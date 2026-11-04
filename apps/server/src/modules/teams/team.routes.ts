import { Router } from 'express';
import { loadTeam } from '../../middleware/team-access';
import * as teamController from './team.controller';

export const teamRoutes = Router();
teamRoutes.post('/', teamController.create);
teamRoutes.get('/:teamId', loadTeam, teamController.get);
