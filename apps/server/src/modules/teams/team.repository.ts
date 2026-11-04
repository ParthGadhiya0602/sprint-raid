import type { ScaleId } from '@sprint-raid/game';
import { sql } from '../../db/client';

export interface TeamRow { id: string; name: string; scaleId: ScaleId }

export async function insertTeam(name: string, scaleId: ScaleId, keyHash: string): Promise<string> {
  const [row] = await sql`
    insert into teams (name, scale_id, facilitator_key_hash)
    values (${name}, ${scaleId}, ${keyHash})
    returning id`;
  return row.id;
}

export async function findTeam(id: string): Promise<TeamRow | null> {
  const [row] = await sql`select id, name, scale_id from teams where id = ${id}`;
  return row ? { id: row.id, name: row.name, scaleId: row.scale_id } : null;
}

export async function findKeyHash(id: string): Promise<string | null> {
  const [row] = await sql`select facilitator_key_hash from teams where id = ${id}`;
  return row?.facilitator_key_hash ?? null;
}
