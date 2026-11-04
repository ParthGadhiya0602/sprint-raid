import type { NextFunction, Request, Response } from 'express';
import type { TeamLocals } from '../../middleware/team-access.middleware';
import { parseOrThrow } from '../../shared/validation';
import { createTeamBody } from './team.schemas';
import type { TeamService } from './team.service';

export class TeamController {
  constructor(private readonly teams: TeamService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, scaleId } = parseOrThrow(createTeamBody, req.body);
      res.status(201).json(await this.teams.create(name, scaleId));
    } catch (err) {
      next(err);
    }
  };

  get = (_req: Request, res: Response<unknown, TeamLocals>): void => {
    res.json(res.locals.team);
  };
}
