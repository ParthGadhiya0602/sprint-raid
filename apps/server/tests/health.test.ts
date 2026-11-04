import { afterAll, expect, test } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { sql } from '../src/db/client';

afterAll(() => sql.end());

test('GET /api/health reports db ok', async () => {
  const res = await request(createApp()).get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ ok: true, db: true });
});
