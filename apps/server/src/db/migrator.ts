import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Database } from './database';

const DEFAULT_DIR = fileURLToPath(new URL('../../db/migrations', import.meta.url));

/** Applies db/migrations/*.sql in order, once each. Safe to run on every start. */
export class Migrator {
  constructor(
    private readonly db: Database,
    private readonly dir: string = DEFAULT_DIR,
  ) {}

  async run(): Promise<string[]> {
    const { sql } = this.db;
    await sql`create table if not exists schema_migrations (name text primary key)`;
    const done = new Set((await sql`select name from schema_migrations`).map((r) => r.name as string));
    const pending = (await readdir(this.dir)).filter((f) => f.endsWith('.sql') && !done.has(f)).sort();
    for (const name of pending) {
      const body = await readFile(path.join(this.dir, name), 'utf8');
      try {
        await sql.begin(async (tx) => {
          await tx.unsafe(body);
          await tx`insert into schema_migrations (name) values (${name})`;
        });
      } catch (err) {
        // The transaction rolled back; name the file so the failure is actionable.
        throw new Error(`Migration ${name} failed: ${(err as Error).message}`, { cause: err });
      }
    }
    return pending;
  }
}
