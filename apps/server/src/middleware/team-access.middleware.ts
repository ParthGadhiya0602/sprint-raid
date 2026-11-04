import type { NextFunction, Request, Response } from 'express';
import type { Team } from '../modules/teams/team.repository';
import type { TeamService } from '../modules/teams/team.service';

export type TeamLocals = { team: Team };

export class TeamAccessMiddleware {
  constructor(private readonly teams: TeamService) {}

  /** Loads :teamId into res.locals.team, or 404. */
  loadTeam = async (req: Request<{ teamId: string }>, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      res.locals.team = await this.teams.getOrThrow(req.params.teamId);
      next();
    } catch (err) {
      next(err);
    }
  };

  /** Requires a valid x-facilitator-key for the loaded team, or 401. */
  requireFacilitator = async (req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      await this.teams.assertFacilitator(res.locals.team.id, req.get('x-facilitator-key'));
      next();
    } catch (err) {
      next(err);
    }
  };
}
