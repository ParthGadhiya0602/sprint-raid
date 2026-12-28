import express, { Router, type Express } from 'express';
import type { Container } from './container';

/** Express application: /api routes, then 404, then the error handler. */
export class App {
  readonly express: Express = express();

  constructor(private readonly container: Container) {
    this.express.disable('x-powered-by');
    this.express.use('/api', this.apiRouter());
    this.express.use(container.errors.notFound);
    this.express.use(container.errors.handle);
  }

  private apiRouter(): Router {
    const { routes } = this.container;
    const api = Router();
    // Jira payloads carry up to 500 issues and a story order up to 5000 ids; everything else stays small.
    api.use(['/teams/:teamId/stories/import-jira', '/teams/:teamId/stories/order', '/teams/:teamId/sprints'], express.json({ limit: '1mb' }));
    api.use(express.json({ limit: '100kb' }));
    api.use(express.text({ type: 'text/csv', limit: '1mb' }));
    api.use('/health', routes.health.router);
    api.use('/teams', routes.teams.router);
    api.use('/teams/:teamId/roster', routes.roster.router);
    api.use('/teams/:teamId/stories', routes.stories.router);
    api.use('/teams/:teamId/sessions', routes.teamSessions.router);
    api.use('/teams/:teamId/sprints', routes.sprints.router);
    api.use('/sessions', routes.sessions.router);
    return api;
  }
}
