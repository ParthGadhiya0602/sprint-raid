import type { NextFunction, Request, Response } from 'express';
import type { TeamLocals } from '../../middleware/team-access.middleware';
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
}
