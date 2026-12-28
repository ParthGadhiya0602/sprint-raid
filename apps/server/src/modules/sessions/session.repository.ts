import type { ScaleId } from '@sprint-raid/game';
import type { Database } from '../../db/database';

export type SessionKind = 'grooming' | 'retro';

export interface Session {
  sessionId: string;
  teamId: string;
  kind: SessionKind;
  /** Retro sessions belong to a sprint. */
  sprintId: string | null;
  /** Stories picked for this session, in order; null means the default set. */
  storyIds: string[] | null;
  createdAt: Date;
  code: string;
  scaleId: ScaleId;
  threshold: number;
  endedAt: Date | null;
}

/** Thrown when a generated room code is already taken. */
export class DuplicateRoomCodeError extends Error {}

const UNIQUE_VIOLATION = '23505';

export class SessionRepository {
  constructor(private readonly db: Database) {}

  async insert(teamId: string, code: string, opts: { kind: SessionKind; threshold?: number; sprintId?: string; storyIds?: string[] }): Promise<string> {
    try {
      const [row] = await this.db.sql`
        insert into sessions (team_id, kind, code, showdown_threshold, sprint_id, story_ids)
        values (${teamId}, ${opts.kind}, ${code}, ${opts.threshold ?? 2}, ${opts.sprintId ?? null},
                ${opts.storyIds ?? null}::uuid[])
        returning id`;
      return row.id;
    } catch (err) {
      // Translate only the error the caller can act on; everything else propagates unchanged.
      if ((err as { code?: string }).code === UNIQUE_VIOLATION) throw new DuplicateRoomCodeError(code);
      throw err;
    }
  }

  async findByCode(code: string): Promise<Session | null> {
    const [row] = await this.db.sql`
      select s.id, s.team_id, s.kind, s.sprint_id, s.story_ids, s.created_at, s.code, s.showdown_threshold, s.ended_at, t.scale_id
      from sessions s join teams t on t.id = s.team_id
      where s.code = ${code}`;
    return row
      ? { sessionId: row.id, teamId: row.team_id, kind: row.kind, sprintId: row.sprint_id, storyIds: row.story_ids, createdAt: row.created_at, code: row.code, scaleId: row.scale_id, threshold: row.showdown_threshold, endedAt: row.ended_at }
      : null;
  }

  async markEnded(sessionId: string): Promise<void> {
    await this.db.sql`update sessions set ended_at = now() where id = ${sessionId}`;
  }
}
