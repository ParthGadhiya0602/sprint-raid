import type { NextFunction, Request, Response } from 'express';
import * as teamService from '../modules/teams/team.service';

export type TeamLocals = { team: teamService.Team };

/** Loads :teamId into res.locals.team, or 404. */
export async function loadTeam(req: Request<{ teamId: string }>, res: Response<unknown, TeamLocals>, next: NextFunction) {
  res.locals.team = await teamService.getTeamOrThrow(req.params.teamId);
  next();
}

/** Requires a valid x-facilitator-key for the loaded team, or 401. */
export async function requireFacilitator(req: Request, res: Response<unknown, TeamLocals>, next: NextFunction) {
  await teamService.assertFacilitator(res.locals.team.id, req.get('x-facilitator-key'));
  next();
}
