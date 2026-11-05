import type { Card } from '@sprint-raid/game';
import type { ApiClient } from './api-client';

export interface SprintSummary {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  source: 'manual' | 'jira';
  jiraSprintId: number | null;
  committed: number;
  done: number;
  storyCount: number;
  doneCount: number;
}

export interface SprintStory { storyId: string; key: string | null; title: string; points: Card | null; hp: number | null; done: boolean }
export interface SprintDetail { summary: SprintSummary; stories: SprintStory[] }
export interface NewManualSprint { name: string; startsAt: string; endsAt: string; storyIds: string[] }

export class SprintsApi {
  constructor(private readonly client: ApiClient) {}

  private base(teamId: string) {
    return `/api/teams/${encodeURIComponent(teamId)}/sprints`;
  }

  list(teamId: string, facilitatorKey: string): Promise<SprintSummary[]> {
    return this.client.get(this.base(teamId), { facilitatorKey });
  }

  createManual(teamId: string, facilitatorKey: string, sprint: NewManualSprint): Promise<{ sprintId: string }> {
    return this.client.post(this.base(teamId), { source: 'manual', ...sprint }, { facilitatorKey });
  }

  detail(teamId: string, facilitatorKey: string, sprintId: string): Promise<SprintDetail> {
    return this.client.get(`${this.base(teamId)}/${encodeURIComponent(sprintId)}`, { facilitatorKey });
  }

  setDone(teamId: string, facilitatorKey: string, sprintId: string, storyId: string, done: boolean): Promise<SprintSummary> {
    return this.client.post(
      `${this.base(teamId)}/${encodeURIComponent(sprintId)}/stories/${encodeURIComponent(storyId)}/done`,
      { done },
      { facilitatorKey },
    );
  }
}
