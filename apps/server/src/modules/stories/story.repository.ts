import { pointsToCard, type ScaleId, type StoryRef } from '@sprint-raid/game';
import type { Database, Executor } from '../../db/database';
import type { ParsedStory } from './csv-story-parser';
import type { JiraIssuePayload } from './story.schemas';

export interface JiraUpsertResult {
  created: number;
  updated: number;
  /** Jira key -> story id, for every issue in the payload. */
  idsByKey: Map<string, string>;
}

export interface ExportRow { key: string | null; title: string; points: string }

const toStoryRef = (r: Record<string, any>): StoryRef => ({
  id: r.id, key: r.ext_key, title: r.title, description: r.description, source: r.source, agreedPoints: r.agreed_points,
});

export class StoryRepository {
  constructor(private readonly db: Database) {}

  /** Runs `fn` in one transaction; repository methods taking an Executor can join it. */
  transaction<T>(fn: (tx: Executor) => Promise<T>): Promise<T> {
    return this.db.sql.begin((tx) => fn(tx)) as Promise<T>;
  }

  async insertMany(teamId: string, stories: ParsedStory[]): Promise<number> {
    if (stories.length === 0) return 0;
    const { sql } = this.db;
    const rows = stories.map((s) => ({ team_id: teamId, ext_key: s.key, title: s.title, description: s.description }));
    const res = await sql`insert into stories ${sql(rows, 'team_id', 'ext_key', 'title', 'description')}`;
    return res.count;
  }

  /**
   * Inserts or updates Jira issues by key. Agreed points are pre-filled from Jira only when empty.
   * Runs on `ex` so a caller can include it in a wider transaction.
   */
  async upsertJira(ex: Executor, teamId: string, scaleId: ScaleId, issues: JiraIssuePayload[]): Promise<JiraUpsertResult> {
    const idsByKey = new Map<string, string>();
    let created = 0;
    for (const issue of issues) {
      const card = pointsToCard(issue.points, scaleId);
      const [row] = await ex`
        insert into stories (team_id, ext_key, title, description, agreed_points, source)
        values (${teamId}, ${issue.key}, ${issue.title}, ${issue.description}, ${card}, 'jira')
        on conflict (team_id, ext_key) where source = 'jira'
        do update set title = excluded.title,
                      description = excluded.description,
                      agreed_points = coalesce(stories.agreed_points, excluded.agreed_points)
        returning id, (xmax = 0) as inserted`;
      idsByKey.set(issue.key, row.id);
      if (row.inserted) created++;
    }
    return { created, updated: issues.length - created, idsByKey };
  }

  async listByTeam(teamId: string, opts: { unestimatedOnly: boolean }): Promise<StoryRef[]> {
    const { sql } = this.db;
    const rows = opts.unestimatedOnly
      ? await sql`select id, ext_key, title, description, source, agreed_points from stories
                  where team_id = ${teamId} and agreed_points is null order by position`
      : await sql`select id, ext_key, title, description, source, agreed_points from stories
                  where team_id = ${teamId} order by position`;
    return rows.map(toStoryRef);
  }

  /** Picked stories in the given order, minus those this session already agreed (a restart reloads the room). */
  async listPicked(teamId: string, sessionId: string, ids: string[]): Promise<StoryRef[]> {
    const { sql } = this.db;
    const rows = await sql`
      select id, ext_key, title, description, source, agreed_points from stories s
      where team_id = ${teamId} and id = any(${ids}::uuid[])
        and not exists (select 1 from story_results r where r.session_id = ${sessionId} and r.story_id = s.id and not r.parked)
      order by array_position(${ids}::uuid[], id)`;
    return rows.map(toStoryRef);
  }

  async countInTeam(teamId: string, ids: string[]): Promise<number> {
    const { sql } = this.db;
    const [row] = await sql`select count(*)::int as n from stories where team_id = ${teamId} and id = any(${ids}::uuid[])`;
    return row.n;
  }

  /** Gives the listed stories their new order inside the positions they already hold; other stories stay put. */
  async reorder(teamId: string, ids: string[]): Promise<void> {
    const { sql } = this.db;
    await sql`
      with listed as (
        select id, position from stories where team_id = ${teamId} and id = any(${ids}::uuid[])
      ), wanted as (
        select id, row_number() over (order by array_position(${ids}::uuid[], id)) as n from listed
      ), slots as (
        select position, row_number() over (order by position) as n from listed
      )
      update stories s set position = slots.position
      from wanted join slots using (n) where s.id = wanted.id`;
  }

  async listAgreed(teamId: string): Promise<ExportRow[]> {
    const rows = await this.db.sql`
      select ext_key, title, agreed_points from stories
      where team_id = ${teamId} and agreed_points is not null order by position`;
    return rows.map((r) => ({ key: r.ext_key, title: r.title, points: r.agreed_points }));
  }
}
