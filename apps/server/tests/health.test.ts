import { afterAll, expect, test } from 'vitest';
import { buildServer } from '../src/app';
import { sql } from '../src/db/client';

afterAll(() => sql.end());

test('GET /api/health reports db ok', async () => {
  const { app } = await buildServer();
  const res = await app.inject({ method: 'GET', url: '/api/health' });
  expect(res.statusCode).toBe(200);
  expect(res.json()).toEqual({ ok: true, db: true });
  await app.close();
});
