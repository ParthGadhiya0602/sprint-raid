import type { Env } from './config/env';
import { Database } from './db/database';
import { ErrorMiddleware } from './middleware/error.middleware';
import { TeamAccessMiddleware } from './middleware/team-access.middleware';
import { HealthController } from './modules/health/health.controller';
import { HealthRoutes } from './modules/health/health.routes';
import { RosterController } from './modules/roster/roster.controller';
import { RosterRepository } from './modules/roster/roster.repository';
import { RosterRoutes } from './modules/roster/roster.routes';
import { RosterService } from './modules/roster/roster.service';
import { ResultRepository } from './modules/sessions/result.repository';
import { SessionController } from './modules/sessions/session.controller';
import { SessionRepository } from './modules/sessions/session.repository';
import { SessionRoutes, TeamSessionRoutes } from './modules/sessions/session.routes';
import { SessionService } from './modules/sessions/session.service';
import { CsvStoryParser } from './modules/stories/csv-story-parser';
import { StoryController } from './modules/stories/story.controller';
import { StoryRepository } from './modules/stories/story.repository';
import { StoryRoutes } from './modules/stories/story.routes';
import { StoryService } from './modules/stories/story.service';
import { SprintController } from './modules/sprints/sprint.controller';
import { SprintRepository } from './modules/sprints/sprint.repository';
import { SprintRoutes } from './modules/sprints/sprint.routes';
import { SprintService } from './modules/sprints/sprint.service';
import { LeaderboardRepository } from './modules/retro/leaderboard.repository';
import { RetroRepository } from './modules/retro/retro.repository';
import { RetroService } from './modules/retro/retro.service';
import { TeamController } from './modules/teams/team.controller';
import { TeamRepository } from './modules/teams/team.repository';
import { TeamRoutes } from './modules/teams/team.routes';
import { TeamService } from './modules/teams/team.service';

/** Composition root: the only place that knows how classes are wired together. */
export class Container {
  readonly db: Database;
  readonly services: { teams: TeamService; roster: RosterService; stories: StoryService; sessions: SessionService; sprints: SprintService; retros: RetroService };
  readonly routes;
  readonly errors = new ErrorMiddleware();

  constructor(readonly env: Env) {
    this.db = new Database(env.DATABASE_URL);

    const teams = new TeamService(new TeamRepository(this.db));
    const roster = new RosterService(new RosterRepository(this.db));
    const storyRepository = new StoryRepository(this.db);
    const stories = new StoryService(storyRepository, new CsvStoryParser());
    const sprints = new SprintService(new SprintRepository(this.db), storyRepository);
    const sessions = new SessionService(new SessionRepository(this.db), new ResultRepository(this.db));
    const retros = new RetroService(new RetroRepository(this.db), new LeaderboardRepository(this.db), sprints, teams);
    this.services = { teams, roster, stories, sessions, sprints, retros };

    const access = new TeamAccessMiddleware(teams);
    const sessionController = new SessionController(sessions, stories);
    this.routes = {
      health: new HealthRoutes(new HealthController(this.db)),
      teams: new TeamRoutes(new TeamController(teams), access),
      roster: new RosterRoutes(new RosterController(roster), access),
      stories: new StoryRoutes(new StoryController(stories), access),
      teamSessions: new TeamSessionRoutes(sessionController, access),
      sprints: new SprintRoutes(new SprintController(sprints, sessions), access),
      sessions: new SessionRoutes(sessionController),
    };
  }
}
