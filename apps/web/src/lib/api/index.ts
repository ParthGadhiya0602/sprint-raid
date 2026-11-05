import { ApiClient } from './api-client';
import { RosterApi } from './roster.api';
import { SessionsApi } from './sessions.api';
import { SprintsApi } from './sprints.api';
import { StoriesApi } from './stories.api';
import { TeamsApi } from './teams.api';

export { ApiError } from './api-client';
export type { RosterMember } from './roster.api';
export type { CsvRowError, ImportResult } from './stories.api';
export type { SessionInfo } from './sessions.api';
export type { NewManualSprint, SprintDetail, SprintStory, SprintSummary } from './sprints.api';
export type { Team } from './teams.api';

// Relative paths: Next rewrites /api/* to the API server.
const client = new ApiClient();

export const api = {
  teams: new TeamsApi(client),
  roster: new RosterApi(client),
  stories: new StoriesApi(client),
  sessions: new SessionsApi(client),
  sprints: new SprintsApi(client),
};
