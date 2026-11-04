import type { ApiClient } from './api-client';

export interface RosterMember { id: string; name: string }

export class RosterApi {
  constructor(private readonly client: ApiClient) {}

  list(teamId: string): Promise<RosterMember[]> {
    return this.client.get(`/api/teams/${encodeURIComponent(teamId)}/roster`);
  }

  /** Adding an existing name (any case) returns that member. */
  add(teamId: string, name: string): Promise<RosterMember> {
    return this.client.post(`/api/teams/${encodeURIComponent(teamId)}/roster`, { name });
  }
}
