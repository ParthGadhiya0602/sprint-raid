import type { ScaleId } from '@sprint-raid/game';
import { sql } from '../../db/client';

export interface SessionRow {
  sessionId: string;
  teamId: string;
  code: string;
  scaleId: ScaleId;
  threshold: number;
  endedAt: Date | null;
}

export async function insert(teamId: string, code: string, threshold: number): Promise<string> {
  const [row] = await sql`
    insert into sessions (team_id, kind, code, showdown_threshold)
    values (${teamId}, 'grooming', ${code}, ${threshold})
    returning id`;
  return row.id;
}

export async function findByCode(code: string): Promise<SessionRow | null> {
  const [row] = await sql`
    select s.id, s.team_id, s.code, s.showdown_threshold, s.ended_at, t.scale_id
    from sessions s join teams t on t.id = s.team_id
    where s.code = ${code}`;
  return row
    ? { sessionId: row.id, teamId: row.team_id, code: row.code, scaleId: row.scale_id, threshold: row.showdown_threshold, endedAt: row.ended_at }
    : null;
}

export async function markEnded(sessionId: string): Promise<void> {
  await sql`update sessions set ended_at = now() where id = ${sessionId}`;
}
