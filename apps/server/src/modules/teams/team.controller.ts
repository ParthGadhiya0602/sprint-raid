import type { Request, Response } from 'express';
import type { TeamLocals } from '../../middleware/team-access';
import { parse } from '../../shared/validation';
import { createTeamBody } from './team.schemas';
import * as teamService from './team.service';

export async function create(req: Request, res: Response) {
  const { name, scaleId } = parse(createTeamBody, req.body);
  res.status(201).json(await teamService.createTeam(name, scaleId));
}

export function get(_req: Request, res: Response<unknown, TeamLocals>) {
  res.json(res.locals.team);
}
