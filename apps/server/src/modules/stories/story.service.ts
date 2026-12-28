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
  async importJira(team: Team, issues: JiraIssuePayload[]): Promise<{ created: number; updated: number; stories: { key: string; id: string }[] }> {
    const { created, updated, idsByKey } = await this.stories.transaction((tx) =>
      this.stories.upsertJira(tx, team.id, team.scaleId, issues),
    );
    return { created, updated, stories: [...idsByKey].map(([key, id]) => ({ key, id })) };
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

  /** Stories for a grooming room: the picked ones still to agree in this session, else every unestimated story. */
  listForGrooming(teamId: string, sessionId: string, storyIds: string[] | null): Promise<StoryRef[]> {
    return storyIds ? this.stories.listPicked(teamId, sessionId, storyIds) : this.listUnestimated(teamId);
  }

  async assertInTeam(teamId: string, storyIds: string[]): Promise<void> {
    if ((await this.stories.countInTeam(teamId, storyIds)) !== storyIds.length) throw new BadRequestError('Some stories are not in this team');
  }

  async reorder(teamId: string, storyIds: string[]): Promise<void> {
    await this.assertInTeam(teamId, storyIds);
    await this.stories.reorder(teamId, storyIds);
  }

  listUnestimated(teamId: string): Promise<StoryRef[]> {
    return this.stories.listByTeam(teamId, { unestimatedOnly: true });
  }
}
