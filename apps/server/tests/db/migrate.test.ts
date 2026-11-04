import { afterAll, beforeAll, expect, test } from 'vitest';
import { sql } from '../../src/db/client';
import { migrate } from '../../src/db/migrate';

beforeAll(async () => {
  await sql`drop schema public cascade`;
  await sql`create schema public`;
});
afterAll(() => sql.end());

test('migrate creates tables and is idempotent', async () => {
  await migrate();
  await migrate();
  const rows = await sql`select table_name from information_schema.tables where table_schema='public'`;
  expect(rows.map((r) => r.table_name)).toEqual(
    expect.arrayContaining(['teams', 'roster_members', 'stories', 'sessions', 'story_results', 'risk_hunter_results', 'schema_migrations']),
  );
});
