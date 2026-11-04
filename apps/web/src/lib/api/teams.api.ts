import type { ScaleId } from '@sprint-raid/game';
import type { ApiClient } from './api-client';

export interface Team { id: string; name: string; scaleId: ScaleId }

export class TeamsApi {
  constructor(private readonly client: ApiClient) {}

  /** The facilitator key is only ever returned here. */
  create(name: string, scaleId: ScaleId): Promise<{ teamId: string; facilitatorKey: string }> {
    return this.client.post('/api/teams', { name, scaleId });
  }

  get(teamId: string): Promise<Team> {
    return this.client.get(`/api/teams/${encodeURIComponent(teamId)}`);
  }
}
