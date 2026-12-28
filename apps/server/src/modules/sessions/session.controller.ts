import type { NextFunction, Request, Response } from 'express';
import type { TeamLocals } from '../../middleware/team-access.middleware';
import { parseOrThrow } from '../../shared/validation';
import type { StoryService } from '../stories/story.service';
import { createSessionBody } from './session.schemas';
import type { SessionService } from './session.service';

export class SessionController {
  constructor(
    private readonly sessions: SessionService,
    private readonly stories: StoryService,
  ) {}

  create = async (req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      const { threshold, storyIds } = parseOrThrow(createSessionBody, req.body ?? {});
      if (storyIds) await this.stories.assertInTeam(res.locals.team.id, storyIds);
      res.status(201).json(await this.sessions.create(res.locals.team.id, threshold, storyIds));
    } catch (err) {
      next(err);
    }
  };

  /** Public lookup used by the join page. */
  getByCode = async (req: Request<{ code: string }>, res: Response, next: NextFunction): Promise<void> => {
    try {
      const s = await this.sessions.getByCodeOrThrow(req.params.code);
      res.json({ teamId: s.teamId, scaleId: s.scaleId, kind: s.kind, ended: !!s.endedAt });
    } catch (err) {
      next(err);
    }
  };
}
