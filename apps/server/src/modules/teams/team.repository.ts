import type { ScaleId } from '@sprint-raid/game';
import type { Database } from '../../db/database';

export interface Team { id: string; name: string; scaleId: ScaleId }

export class TeamRepository {
  constructor(private readonly db: Database) {}

  async insert(name: string, scaleId: ScaleId, keyHash: string): Promise<string> {
    const [row] = await this.db.sql`
      insert into teams (name, scale_id, facilitator_key_hash)
      values (${name}, ${scaleId}, ${keyHash})
      returning id`;
    return row.id;
  }

  async findById(id: string): Promise<Team | null> {
    const [row] = await this.db.sql`select id, name, scale_id from teams where id = ${id}`;
    return row ? { id: row.id, name: row.name, scaleId: row.scale_id } : null;
  }

  async findKeyHash(id: string): Promise<string | null> {
    const [row] = await this.db.sql`select facilitator_key_hash from teams where id = ${id}`;
    return row?.facilitator_key_hash ?? null;
  }
}
