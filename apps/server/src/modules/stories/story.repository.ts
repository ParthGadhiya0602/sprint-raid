import type { StoryRef } from '@sprint-raid/game';
import type { Database } from '../../db/database';
import type { ParsedStory } from './csv-story-parser';

export class StoryRepository {
  constructor(private readonly db: Database) {}

  async insertMany(teamId: string, stories: ParsedStory[]): Promise<number> {
    if (stories.length === 0) return 0;
    const { sql } = this.db;
    const rows = stories.map((s) => ({ team_id: teamId, ext_key: s.key, title: s.title, description: s.description }));
    const res = await sql`insert into stories ${sql(rows, 'team_id', 'ext_key', 'title', 'description')}`;
    return res.count;
  }

  async listByTeam(teamId: string, opts: { unestimatedOnly: boolean }): Promise<StoryRef[]> {
    const { sql } = this.db;
    const rows = opts.unestimatedOnly
      ? await sql`select id, ext_key, title, description from stories
                  where team_id = ${teamId} and agreed_points is null order by created_at`
      : await sql`select id, ext_key, title, description from stories
                  where team_id = ${teamId} order by created_at`;
    return rows.map((r) => ({ id: r.id, key: r.ext_key, title: r.title, description: r.description }));
  }
}
