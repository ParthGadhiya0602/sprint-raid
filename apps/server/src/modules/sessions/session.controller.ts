import type { Request, Response } from 'express';
import type { TeamLocals } from '../../middleware/team-access';
import { parse } from '../../shared/validation';
import { createSessionBody } from './session.schemas';
import * as sessionService from './session.service';

export async function create(req: Request, res: Response<unknown, TeamLocals>) {
  const { threshold } = parse(createSessionBody, req.body ?? {});
  res.status(201).json(await sessionService.createSession(res.locals.team.id, threshold));
}

/** Public lookup used by the join page. */
export async function getByCode(req: Request<{ code: string }>, res: Response) {
  const s = await sessionService.getByCodeOrThrow(req.params.code);
  res.json({ teamId: s.teamId, scaleId: s.scaleId, ended: !!s.endedAt });
}
