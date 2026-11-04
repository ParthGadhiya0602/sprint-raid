import type { ScaleId } from '@sprint-raid/game';
import type { Database } from '../../db/database';

export interface Session {
  sessionId: string;
  teamId: string;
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

  async insert(teamId: string, code: string, threshold: number): Promise<string> {
    try {
      const [row] = await this.db.sql`
        insert into sessions (team_id, kind, code, showdown_threshold)
        values (${teamId}, 'grooming', ${code}, ${threshold})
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
      select s.id, s.team_id, s.code, s.showdown_threshold, s.ended_at, t.scale_id
      from sessions s join teams t on t.id = s.team_id
      where s.code = ${code}`;
    return row
      ? { sessionId: row.id, teamId: row.team_id, code: row.code, scaleId: row.scale_id, threshold: row.showdown_threshold, endedAt: row.ended_at }
      : null;
  }

  async markEnded(sessionId: string): Promise<void> {
    await this.db.sql`update sessions set ended_at = now() where id = ${sessionId}`;
  }
}
