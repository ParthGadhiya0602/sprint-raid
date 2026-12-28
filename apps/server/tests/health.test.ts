import { afterAll, expect, test } from 'vitest';
import request from 'supertest';
import { App } from '../src/app';
import { loadEnv } from '../src/config/env';
import { Container } from '../src/container';

const container = new Container(loadEnv());
afterAll(() => container.db.close());

test('GET /api/health reports db ok', async () => {
  const res = await request(new App(container).express).get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ ok: true, db: true, storyPicks: true });
});
