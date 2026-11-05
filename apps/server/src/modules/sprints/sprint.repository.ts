import type { Card } from '@sprint-raid/game';
import type { Database, Executor } from '../../db/database';

export interface SprintRow {
  id: string;
  teamId: string;
  name: string;
  source: 'manual' | 'jira';
  jiraSprintId: number | null;
  startsAt: Date;
  endsAt: Date;
  committedHp: number;
}

export interface SprintStoryRow {
  sprintId: string;
  storyId: string;
  key: string | null;
  title: string;
  points: Card | null;
  doneAt: Date | null;
}

export interface NewSprintStory { storyId: string; points: Card | null; done: boolean }

/** Thrown when the team already has a sprint for this Jira sprint id. */
export class DuplicateJiraSprintError extends Error {}

const UNIQUE_VIOLATION = '23505';

const toSprint = (r: Record<string, any>): SprintRow => ({
  id: r.id,
  teamId: r.team_id,
  name: r.name,
  source: r.source,
  jiraSprintId: r.jira_sprint_id,
  startsAt: r.starts_at,
  endsAt: r.ends_at,
  committedHp: r.committed_hp,
});

const toStory = (r: Record<string, any>): SprintStoryRow => ({
  sprintId: r.sprint_id,
  storyId: r.story_id,
  key: r.ext_key,
  title: r.title,
  points: r.points,
  doneAt: r.done_at,
});

export class SprintRepository {
  constructor(private readonly db: Database) {}

  transaction<T>(fn: (tx: Executor) => Promise<T>): Promise<T> {
    return this.db.sql.begin((tx) => fn(tx)) as Promise<T>;
  }

  async insert(ex: Executor, s: Omit<SprintRow, 'id'>): Promise<string> {
    try {
      const [row] = await ex`
        insert into sprints (team_id, name, source, jira_sprint_id, starts_at, ends_at, committed_hp)
        values (${s.teamId}, ${s.name}, ${s.source}, ${s.jiraSprintId}, ${s.startsAt}, ${s.endsAt}, ${s.committedHp})
        returning id`;
      return row.id;
    } catch (err) {
      if ((err as { code?: string }).code === UNIQUE_VIOLATION) throw new DuplicateJiraSprintError();
      throw err;
    }
  }

  /** Adds stories; on re-sync updates points (when known) and done state. `done_at` keeps the first done time. */
  async upsertStories(ex: Executor, sprintId: string, stories: NewSprintStory[]): Promise<void> {
    for (const s of stories) {
      await ex`
        insert into sprint_stories (sprint_id, story_id, points, done_at)
        values (${sprintId}, ${s.storyId}, ${s.points}, ${s.done ? new Date() : null})
        on conflict (sprint_id, story_id) do update
        set points = coalesce(excluded.points, sprint_stories.points),
            done_at = case when excluded.done_at is null then null
                           else coalesce(sprint_stories.done_at, excluded.done_at) end`;
    }
  }

  async findForTeam(teamId: string, sprintId: string): Promise<SprintRow | null> {
    const [row] = await this.db.sql`select * from sprints where id = ${sprintId} and team_id = ${teamId}`;
    return row ? toSprint(row) : null;
  }

  async findById(sprintId: string): Promise<SprintRow | null> {
    const [row] = await this.db.sql`select * from sprints where id = ${sprintId}`;
    return row ? toSprint(row) : null;
  }

  async listForTeam(teamId: string): Promise<SprintRow[]> {
    const rows = await this.db.sql`select * from sprints where team_id = ${teamId} order by starts_at desc, created_at desc`;
    return rows.map(toSprint);
  }

  async storiesFor(sprintIds: string[]): Promise<SprintStoryRow[]> {
    if (sprintIds.length === 0) return [];
    const rows = await this.db.sql`
      select ss.sprint_id, ss.story_id, ss.points, ss.done_at, s.ext_key, s.title
      from sprint_stories ss join stories s on s.id = ss.story_id
      where ss.sprint_id in ${this.db.sql(sprintIds)}
      order by s.created_at`;
    return rows.map(toStory);
  }

  /** The team's stories among `ids` that have agreed points. */
  async estimatedStories(ex: Executor, teamId: string, ids: string[]): Promise<{ id: string; agreedPoints: Card }[]> {
    const rows = await ex`
      select id, agreed_points from stories
      where team_id = ${teamId} and id in ${ex(ids)} and agreed_points is not null`;
    return rows.map((r) => ({ id: r.id, agreedPoints: r.agreed_points }));
  }

  async agreedPoints(ex: Executor, ids: string[]): Promise<Map<string, Card | null>> {
    const rows = await ex`select id, agreed_points from stories where id in ${ex(ids)}`;
    return new Map(rows.map((r) => [r.id as string, r.agreed_points as Card | null]));
  }

  /** Returns false when the story is not in the sprint. */
  async setDone(sprintId: string, storyId: string, done: boolean): Promise<boolean> {
    const res = await this.db.sql`
      update sprint_stories
      set done_at = ${done ? this.db.sql`coalesce(done_at, now())` : null}
      where sprint_id = ${sprintId} and story_id = ${storyId}`;
    return res.count > 0;
  }
}
