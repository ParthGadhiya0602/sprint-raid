import { sql } from '../../db/client';

export interface RosterMember { id: string; name: string }

/** Case-insensitive duplicate returns the existing member. */
export async function upsertMember(teamId: string, name: string): Promise<RosterMember> {
  const [row] = await sql`
    insert into roster_members (team_id, name) values (${teamId}, ${name})
    on conflict (team_id, lower(name)) do update set name = roster_members.name
    returning id, name`;
  return { id: row.id, name: row.name };
}

export async function listMembers(teamId: string): Promise<RosterMember[]> {
  const rows = await sql`select id, name from roster_members where team_id = ${teamId} order by created_at, name`;
  return rows.map((r) => ({ id: r.id, name: r.name }));
}

export async function findMember(teamId: string, memberId: string): Promise<RosterMember | null> {
  const [row] = await sql`select id, name from roster_members where team_id = ${teamId} and id = ${memberId}`;
  return row ? { id: row.id, name: row.name } : null;
}
