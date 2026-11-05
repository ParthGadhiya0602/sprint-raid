import type { ScaleId } from '@sprint-raid/game';
import type { ApiClient } from './api-client';

export interface SessionInfo { teamId: string; scaleId: ScaleId; kind: 'grooming' | 'retro'; ended: boolean }

export class SessionsApi {
  constructor(private readonly client: ApiClient) {}

  create(teamId: string, facilitatorKey: string, threshold: number): Promise<{ sessionId: string; code: string }> {
    return this.client.post(`/api/teams/${encodeURIComponent(teamId)}/sessions`, { threshold }, { facilitatorKey });
  }

  startRetro(teamId: string, facilitatorKey: string, sprintId: string): Promise<{ sessionId: string; code: string }> {
    return this.client.post(`/api/teams/${encodeURIComponent(teamId)}/sprints/${encodeURIComponent(sprintId)}/retro`, undefined, { facilitatorKey });
  }

  get(code: string): Promise<SessionInfo> {
    return this.client.get(`/api/sessions/${encodeURIComponent(code)}`);
  }
}
