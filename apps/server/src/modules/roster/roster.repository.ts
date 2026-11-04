import type { Database } from '../../db/database';

export interface RosterMember { id: string; name: string }

export class RosterRepository {
  constructor(private readonly db: Database) {}

  /** Case-insensitive duplicate returns the existing member. */
  async upsert(teamId: string, name: string): Promise<RosterMember> {
    const [row] = await this.db.sql`
      insert into roster_members (team_id, name) values (${teamId}, ${name})
      on conflict (team_id, lower(name)) do update set name = roster_members.name
      returning id, name`;
    return { id: row.id, name: row.name };
  }

  async listByTeam(teamId: string): Promise<RosterMember[]> {
    const rows = await this.db.sql`select id, name from roster_members where team_id = ${teamId} order by created_at, name`;
    return rows.map((r) => ({ id: r.id, name: r.name }));
  }

  async findInTeam(teamId: string, memberId: string): Promise<RosterMember | null> {
    const [row] = await this.db.sql`select id, name from roster_members where team_id = ${teamId} and id = ${memberId}`;
    return row ? { id: row.id, name: row.name } : null;
  }
}
