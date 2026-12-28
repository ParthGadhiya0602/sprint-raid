import type { NextFunction, Request, Response } from 'express';
import type { TeamLocals } from '../../middleware/team-access.middleware';
import { parseOrThrow } from '../../shared/validation';
import { importJiraBody, storyOrderBody } from './story.schemas';
import type { StoryService } from './story.service';

export class StoryController {
  constructor(private readonly stories: StoryService) {}

  list = async (_req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      res.json(await this.stories.listAll(res.locals.team.id));
    } catch (err) {
      next(err);
    }
  };

  importCsv = async (req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      res.json(await this.stories.importCsv(res.locals.team.id, req.body));
    } catch (err) {
      next(err);
    }
  };

  importJira = async (req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      const { issues } = parseOrThrow(importJiraBody, req.body ?? {});
      res.json(await this.stories.importJira(res.locals.team, issues));
    } catch (err) {
      next(err);
    }
  };

  reorder = async (req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      const { storyIds } = parseOrThrow(storyOrderBody, req.body ?? {});
      await this.stories.reorder(res.locals.team.id, storyIds);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  };

  exportCsv = async (_req: Request, res: Response<unknown, TeamLocals>, next: NextFunction): Promise<void> => {
    try {
      const csv = await this.stories.exportCsv(res.locals.team.id);
      res.type('text/csv').attachment('sprint-raid-points.csv').send(csv);
    } catch (err) {
      next(err);
    }
  };
}
