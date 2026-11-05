import type { Card } from '@sprint-raid/game';
import type { Database } from '../../db/database';

export interface GroomingResult { firstVotes: Record<string, Card>; showdowns: number; agreed: Card | null }

/** Reads the history the Oracle leaderboard needs: first votes, Risk Hunter points, earlier retros. */
export class LeaderboardRepository {
  constructor(private readonly db: Database) {}

  /** Latest non-parked grooming result per story. Stories never groomed are absent. */
  async groomingResults(storyIds: string[]): Promise<Map<string, GroomingResult>> {
    if (storyIds.length === 0) return new Map();
    const { sql } = this.db;
    const rows = await sql`
      select distinct on (story_id) story_id, first_votes, showdowns, agreed_points
      from story_results
      where story_id in ${sql(storyIds)} and not parked
      order by story_id, created_at desc`;
    return new Map(rows.map((r) => [r.story_id as string, { firstVotes: r.first_votes, showdowns: r.showdowns, agreed: r.agreed_points }]));
  }

  /** Risk Hunter points from grooming sessions that ended after the previous retro and before this one began. */
  async hunterPoints(teamId: string, retroSessionId: string): Promise<Record<string, number>> {
    const rows = await this.db.sql`
      with cur as (select created_at from sessions where id = ${retroSessionId}),
           prev as (select max(ended_at) as at from sessions
                    where team_id = ${teamId} and kind = 'retro' and ended_at is not null and id <> ${retroSessionId})
      select r.points from risk_hunter_results r
      join sessions s on s.id = r.session_id
      where s.team_id = ${teamId} and s.kind = 'grooming' and s.ended_at is not null
        and s.ended_at < (select created_at from cur)
        and ((select at from prev) is null or s.ended_at > (select at from prev))`;
    const total: Record<string, number> = {};
    for (const r of rows) {
      for (const [memberId, pts] of Object.entries(r.points as Record<string, number>)) total[memberId] = (total[memberId] ?? 0) + pts;
    }
    return total;
  }

  /** Per member: consecutive earlier retros (newest first) with at least one exact Oracle hit. */
  async priorStreaks(teamId: string, retroSessionId: string): Promise<Record<string, number>> {
    const { sql } = this.db;
    const retros = await sql`
      select id from sessions
      where team_id = ${teamId} and kind = 'retro' and ended_at is not null and id <> ${retroSessionId}
      order by ended_at desc limit 50`;
    if (retros.length === 0) return {};
    const ids = retros.map((r) => r.id as string);
    const rows = await sql`select session_id, member_id, exact_hits from oracle_results where session_id in ${sql(ids)}`;
    const hit = new Set(rows.filter((r) => r.exact_hits > 0).map((r) => `${r.session_id}:${r.member_id}`));
    const members = new Set(rows.map((r) => r.member_id as string));
    const streaks: Record<string, number> = {};
    for (const m of members) {
      let n = 0;
      while (n < ids.length && hit.has(`${ids[n]}:${m}`)) n++;
      if (n > 0) streaks[m] = n;
    }
    return streaks;
  }

  async rosterNames(teamId: string): Promise<Record<string, string>> {
    const rows = await this.db.sql`select id, name from roster_members where team_id = ${teamId}`;
    return Object.fromEntries(rows.map((r) => [r.id as string, r.name as string]));
  }
}
