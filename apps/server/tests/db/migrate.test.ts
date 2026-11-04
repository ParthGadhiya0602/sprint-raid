import { afterAll, beforeAll, expect, test } from 'vitest';
import { loadEnv } from '../../src/config/env';
import { Database } from '../../src/db/database';
import { Migrator } from '../../src/db/migrator';

const db = new Database(loadEnv().DATABASE_URL);

beforeAll(async () => {
  await db.sql`drop schema public cascade`;
  await db.sql`create schema public`;
});
afterAll(() => db.close());

test('migrate creates tables and is idempotent', async () => {
  await new Migrator(db).run();
  expect(await new Migrator(db).run()).toEqual([]);
  const rows = await db.sql`select table_name from information_schema.tables where table_schema='public'`;
  expect(rows.map((r) => r.table_name)).toEqual(
    expect.arrayContaining(['teams', 'roster_members', 'stories', 'sessions', 'story_results', 'risk_hunter_results', 'schema_migrations']),
  );
});
