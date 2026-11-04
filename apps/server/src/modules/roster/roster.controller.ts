import type { NextFunction, Request, Response } from 'express';
import type { TeamLocals } from '../../middleware/team-access.middleware';
import { parseOrThrow } from '../../shared/validation';
import { addMemberBody } from './roster.schemas';
import type { RosterService } from './roster.service';

export class RosterController {
  constructor(private readonly roster: RosterService) {}

  list = async (_req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      res.json(await this.roster.list(res.locals.team.id));
    } catch (err) {
      next(err);
    }
  };

  add = async (req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      const { name } = parseOrThrow(addMemberBody, req.body);
      res.status(201).json(await this.roster.add(res.locals.team.id, name));
    } catch (err) {
      next(err);
    }
  };
}
