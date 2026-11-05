import Papa from 'papaparse';
import type { StoryRef } from '@sprint-raid/game';
import { BadRequestError } from '../../shared/http-errors';
import type { Team } from '../teams/team.repository';
import type { CsvRowError, CsvStoryParser } from './csv-story-parser';
import type { StoryRepository } from './story.repository';
import type { JiraIssuePayload } from './story.schemas';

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

  /** Upserts issues sent by the read-only Jira extension, atomically. */
  async importJira(team: Team, issues: JiraIssuePayload[]): Promise<{ created: number; updated: number }> {
    const { created, updated } = await this.stories.transaction((tx) =>
      this.stories.upsertJira(tx, team.id, team.scaleId, issues),
    );
    return { created, updated };
  }

  /** `key,title,points` for every agreed story. Formula-looking cells are escaped for spreadsheet safety. */
  async exportCsv(teamId: string): Promise<string> {
    const rows = await this.stories.listAgreed(teamId);
    return Papa.unparse(
      { fields: ['key', 'title', 'points'], data: rows.map((r) => [r.key ?? '', r.title, r.points]) },
      { escapeFormulae: true },
    );
  }

  listAll(teamId: string): Promise<StoryRef[]> {
    return this.stories.listByTeam(teamId, { unestimatedOnly: false });
  }

  listUnestimated(teamId: string): Promise<StoryRef[]> {
    return this.stories.listByTeam(teamId, { unestimatedOnly: true });
  }
}
