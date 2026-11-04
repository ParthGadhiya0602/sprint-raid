import type { Request, Response } from 'express';
import type { TeamLocals } from '../../middleware/team-access';
import * as storyService from './story.service';

export async function list(_req: Request, res: Response<unknown, TeamLocals>) {
  res.json(await storyService.listAll(res.locals.team.id));
}

export async function importCsv(req: Request, res: Response<unknown, TeamLocals>) {
  res.json(await storyService.importCsv(res.locals.team.id, req.body));
}
