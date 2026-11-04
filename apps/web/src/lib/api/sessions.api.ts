import type { ScaleId } from '@sprint-raid/game';
import type { ApiClient } from './api-client';

export interface SessionInfo { teamId: string; scaleId: ScaleId; ended: boolean }

export class SessionsApi {
  constructor(private readonly client: ApiClient) {}

  create(teamId: string, facilitatorKey: string, threshold: number): Promise<{ sessionId: string; code: string }> {
    return this.client.post(`/api/teams/${encodeURIComponent(teamId)}/sessions`, { threshold }, { facilitatorKey });
  }

  get(code: string): Promise<SessionInfo> {
    return this.client.get(`/api/sessions/${encodeURIComponent(code)}`);
  }
}
