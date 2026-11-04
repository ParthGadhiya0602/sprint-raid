import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { generateRoomCode, type Card, type ScaleId, type StoryRef } from '@sprint-raid/game';
import type { ParsedStory } from '../import/csv';
import { sql } from './client';

const hashKey = (key: string) => createHash('sha256').update(key).digest();
const cryptoRng = () => randomInt(0, 2 ** 32) / 2 ** 32;

// shortcut: facilitator key instead of accounts, replace with email+password accounts in week 2
export async function createTeam(name: string, scaleId: ScaleId): Promise<{ teamId: string; facilitatorKey: string }> {
  const facilitatorKey = randomBytes(32).toString('base64url');
  const [row] = await sql`
    insert into teams (name, scale_id, facilitator_key_hash)
    values (${name.trim()}, ${scaleId}, ${hashKey(facilitatorKey).toString('hex')})
    returning id`;
  return { teamId: row.id, facilitatorKey };
}

export async function getTeam(teamId: string): Promise<{ id: string; name: string; scaleId: ScaleId } | null> {
  const [row] = await sql`select id, name, scale_id from teams where id = ${teamId}`;
  return row ? { id: row.id, name: row.name, scaleId: row.scale_id } : null;
}

export async function verifyFacilitator(teamId: string, key: string): Promise<boolean> {
  const [row] = await sql`select facilitator_key_hash from teams where id = ${teamId}`;
  if (!row || !key) return false;
  return timingSafeEqual(Buffer.from(row.facilitator_key_hash, 'hex'), hashKey(key));
}

/** Trims; a case-insensitive duplicate returns the existing member. */
export async function addRosterMember(teamId: string, name: string): Promise<{ id: string; name: string }> {
  const clean = name.trim();
  const [row] = await sql`
    insert into roster_members (team_id, name) values (${teamId}, ${clean})
    on conflict (team_id, lower(name)) do update set name = roster_members.name
    returning id, name`;
  return { id: row.id, name: row.name };
}

export async function listRoster(teamId: string): Promise<{ id: string; name: string }[]> {
  const rows = await sql`select id, name from roster_members where team_id = ${teamId} order by created_at, name`;
  return rows.map((r) => ({ id: r.id, name: r.name }));
}

export async function insertStories(teamId: string, stories: ParsedStory[]): Promise<number> {
  if (stories.length === 0) return 0;
  const rows = stories.map((s) => ({ team_id: teamId, ext_key: s.key, title: s.title, description: s.description }));
  const res = await sql`insert into stories ${sql(rows, 'team_id', 'ext_key', 'title', 'description')}`;
  return res.count;
}

export async function listStories(teamId: string, opts: { unestimatedOnly: boolean }): Promise<StoryRef[]> {
  const rows = opts.unestimatedOnly
    ? await sql`select id, ext_key, title, description from stories where team_id = ${teamId} and agreed_points is null order by created_at`
    : await sql`select id, ext_key, title, description from stories where team_id = ${teamId} order by created_at`;
  return rows.map((r) => ({ id: r.id, key: r.ext_key, title: r.title, description: r.description }));
}

export async function createSession(teamId: string, threshold = 2): Promise<{ sessionId: string; code: string }> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateRoomCode(cryptoRng);
    try {
      const [row] = await sql`
        insert into sessions (team_id, kind, code, showdown_threshold)
        values (${teamId}, 'grooming', ${code}, ${threshold}) returning id`;
      return { sessionId: row.id, code };
    } catch (err) {
      if ((err as { code?: string }).code !== '23505') throw err; // unique violation: try another code
    }
  }
  throw new Error('Could not allocate a room code');
}

export async function getSessionByCode(code: string): Promise<{
  sessionId: string; teamId: string; scaleId: ScaleId; threshold: number; endedAt: Date | null;
} | null> {
  const [row] = await sql`
    select s.id, s.team_id, s.showdown_threshold, s.ended_at, t.scale_id
    from sessions s join teams t on t.id = s.team_id
    where s.code = ${code.toUpperCase()}`;
  return row
    ? { sessionId: row.id, teamId: row.team_id, scaleId: row.scale_id, threshold: row.showdown_threshold, endedAt: row.ended_at }
    : null;
}

export async function saveStoryResult(r: {
  sessionId: string; storyId: string; firstVotes: Record<string, Card>; finalVotes: Record<string, Card>;
  agreedPoints: Card | null; parked: boolean; showdowns: number;
}): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`
      insert into story_results (session_id, story_id, first_votes, final_votes, agreed_points, parked, showdowns)
      values (${r.sessionId}, ${r.storyId}, ${tx.json(r.firstVotes)}, ${tx.json(r.finalVotes)},
              ${r.agreedPoints}, ${r.parked}, ${r.showdowns})`;
    if (!r.parked) await tx`update stories set agreed_points = ${r.agreedPoints} where id = ${r.storyId}`;
  });
}

export async function saveHunterResult(r: {
  sessionId: string; hunterMemberId: string; riskRaised: string | null; riskWasReal: boolean;
  guesses: Record<string, string>; points: Record<string, number>;
}): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`
      insert into risk_hunter_results (session_id, hunter_member_id, risk_raised, risk_was_real, guesses, points)
      values (${r.sessionId}, ${r.hunterMemberId}, ${r.riskRaised}, ${r.riskWasReal}, ${tx.json(r.guesses)}, ${tx.json(r.points)})`;
    await tx`update sessions set ended_at = now() where id = ${r.sessionId}`;
  });
}

export async function endSession(sessionId: string): Promise<void> {
  await sql`update sessions set ended_at = now() where id = ${sessionId}`;
}
