import type { StoryRef } from '@sprint-raid/game';
import { BadRequestError } from '../../shared/http-errors';
import type { CsvRowError, CsvStoryParser } from './csv-story-parser';
import type { StoryRepository } from './story.repository';

export class StoryService {
  constructor(
    private readonly stories: StoryRepository,
    private readonly parser: CsvStoryParser,
  ) {}

  async importCsv(teamId: string, csv: unknown): Promise<{ imported: number; errors: CsvRowError[] }> {
    if (typeof csv !== 'string') throw new BadRequestError('Send the CSV as text/csv');
    const { stories, errors } = this.parser.parse(csv);
    return { imported: await this.stories.insertMany(teamId, stories), errors };
  }

  listAll(teamId: string): Promise<StoryRef[]> {
    return this.stories.listByTeam(teamId, { unestimatedOnly: false });
  }

  listUnestimated(teamId: string): Promise<StoryRef[]> {
    return this.stories.listByTeam(teamId, { unestimatedOnly: true });
  }
}
