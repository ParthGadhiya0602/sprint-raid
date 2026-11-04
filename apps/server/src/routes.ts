import express, { Router } from 'express';
import { healthRoutes } from './modules/health/health.routes';
import { rosterRoutes } from './modules/roster/roster.routes';
import { sessionRoutes, teamSessionRoutes } from './modules/sessions/session.routes';
import { storyRoutes } from './modules/stories/story.routes';
import { teamRoutes } from './modules/teams/team.routes';

/** Everything under /api. */
export function apiRouter() {
  const api = Router();
  api.use(express.json({ limit: '100kb' }));
  api.use(express.text({ type: 'text/csv', limit: '1mb' }));

  api.use('/health', healthRoutes);
  api.use('/teams', teamRoutes);
  api.use('/teams/:teamId/roster', rosterRoutes);
  api.use('/teams/:teamId/stories', storyRoutes);
  api.use('/teams/:teamId/sessions', teamSessionRoutes);
  api.use('/sessions', sessionRoutes);
  return api;
}
