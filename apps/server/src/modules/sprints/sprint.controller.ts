import type { NextFunction, Request, Response } from 'express';
import type { TeamLocals } from '../../middleware/team-access.middleware';
import { parseOrThrow } from '../../shared/validation';
import { createSprintBody, jiraSyncBody, setDoneBody, startRetroBody } from './sprint.schemas';
import type { SessionService } from '../sessions/session.service';
import type { SprintService } from './sprint.service';

type SprintParams = { sprintId: string };

export class SprintController {
  constructor(
    private readonly sprints: SprintService,
    private readonly sessions: SessionService,
  ) {}

  /** Opens a retro room for the sprint; the host page connects with the returned code. */
  startRetro = async (req: Request<SprintParams>, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      const { storyIds } = parseOrThrow(startRetroBody, req.body ?? {});
      const sprint = await this.sprints.getOrThrow(res.locals.team.id, req.params.sprintId);
      if (storyIds) await this.sprints.assertDone(res.locals.team, sprint.id, storyIds);
      res.status(201).json(await this.sessions.createRetro(res.locals.team.id, sprint.id, storyIds));
    } catch (err) {
      next(err);
    }
  };

  list = async (_req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      res.json(await this.sprints.list(res.locals.team));
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      const body = parseOrThrow(createSprintBody, req.body ?? {});
      const result = body.source === 'manual'
        ? await this.sprints.createManual(res.locals.team, body)
        : await this.sprints.createFromJira(res.locals.team, body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  detail = async (req: Request<SprintParams>, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      res.json(await this.sprints.detail(res.locals.team, req.params.sprintId));
    } catch (err) {
      next(err);
    }
  };

  setDone = async (req: Request<SprintParams & { storyId: string }>, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      const { done } = parseOrThrow(setDoneBody, req.body ?? {});
      res.json(await this.sprints.setDone(res.locals.team, req.params.sprintId, req.params.storyId, done));
    } catch (err) {
      next(err);
    }
  };

  jiraSync = async (req: Request<SprintParams>, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      const { issues } = parseOrThrow(jiraSyncBody, req.body ?? {});
      res.json(await this.sprints.jiraSync(res.locals.team, req.params.sprintId, issues));
    } catch (err) {
      next(err);
    }
  };
}
