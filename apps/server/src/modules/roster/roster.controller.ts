import type { Request, Response } from 'express';
import type { TeamLocals } from '../../middleware/team-access';
import { parse } from '../../shared/validation';
import { addMemberBody } from './roster.schemas';
import * as rosterService from './roster.service';

export async function list(_req: Request, res: Response<unknown, TeamLocals>) {
  res.json(await rosterService.listMembers(res.locals.team.id));
}

export async function add(req: Request, res: Response<unknown, TeamLocals>) {
  const { name } = parse(addMemberBody, req.body);
  res.status(201).json(await rosterService.addMember(res.locals.team.id, name));
}
