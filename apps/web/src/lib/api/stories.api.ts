import type { StoryRef } from '@sprint-raid/game';
import type { ApiClient } from './api-client';

export interface CsvRowError { row: number; message: string }
export interface ImportResult { imported: number; errors: CsvRowError[] }

export class StoriesApi {
  constructor(private readonly client: ApiClient) {}

  list(teamId: string, facilitatorKey: string): Promise<StoryRef[]> {
    return this.client.get(`/api/teams/${encodeURIComponent(teamId)}/stories`, { facilitatorKey });
  }

  exportCsv(teamId: string, facilitatorKey: string): Promise<Blob> {
    return this.client.download(`/api/teams/${encodeURIComponent(teamId)}/stories/export.csv`, { facilitatorKey });
  }

  /** Saves a new order; `storyIds` is the list as it should appear. */
  reorder(teamId: string, facilitatorKey: string, storyIds: string[]): Promise<void> {
    return this.client.post(`/api/teams/${encodeURIComponent(teamId)}/stories/order`, { storyIds }, { facilitatorKey });
  }

  importCsv(teamId: string, facilitatorKey: string, csv: string): Promise<ImportResult> {
    return this.client.post(`/api/teams/${encodeURIComponent(teamId)}/stories/import`, csv, {
      facilitatorKey,
      contentType: 'text/csv',
    });
  }
}
