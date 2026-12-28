import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import type { Server } from 'socket.io';
import request from 'supertest';
import { App } from '../src/app';
import { loadEnv } from '../src/config/env';
import { Container } from '../src/container';
import { Migrator } from '../src/db/migrator';
import { RoomRegistry } from '../src/realtime/room-registry';
import { RoomService } from '../src/realtime/room.service';

const container = new Container(loadEnv());
const { db, services } = container;
const app = new App(container).express;

beforeAll(async () => {
  await db.sql`drop schema public cascade`;
  await db.sql`create schema public`;
  await new Migrator(db).run();
});
afterAll(() => db.close());

let teamId: string;
let key: string;
let ids: Record<string, string>;

const issue = (k: string, points: number | null, done = false) =>
  ({ key: k, title: k, description: '', points, statusCategory: done ? ('done' as const) : ('new' as const) });
const ISSUES = [issue('AA-1', null), issue('AA-2', 5), issue('AA-3', 3, true), issue('AA-4', 2, true)];

const post = (path: string, body: object) => request(app).post(`/api/teams/${teamId}${path}`).set('x-facilitator-key', key).send(body);
const listKeys = async () => (await services.stories.listAll(teamId)).map((s) => s.key);
/** Loads the room with an empty registry, as after a server restart. */
const loadRoom = (code: string) =>
  new RoomService({} as Server, new RoomRegistry(), { rng: Math.random, now: Date.now }, services.sessions, services.stories).load(code);

beforeEach(async () => {
  ({ teamId, facilitatorKey: key } = await services.teams.create('Test', 'fibonacci'));
  const res = await post('/stories/import-jira', { issues: ISSUES });
  expect(res.status).toBe(200);
  ids = Object.fromEntries(res.body.stories.map((s: { key: string; id: string }) => [s.key, s.id]));
});

test('grooming loads only the picked stories, in order, and drops agreed ones after a restart', async () => {
  const res = await post('/sessions', { storyIds: [ids['AA-2'], ids['AA-1']] });
  expect(res.status).toBe(201);
  const room = await loadRoom(res.body.code);
  expect(room.stories.map((s) => s.key)).toEqual(['AA-2', 'AA-1']);
  await services.sessions.saveStoryResult({
    sessionId: res.body.sessionId, storyId: ids['AA-2'], firstVotes: {}, finalVotes: {}, agreedPoints: '8', parked: false, showdowns: 0,
  });
  expect((await loadRoom(res.body.code)).stories.map((s) => s.key)).toEqual(['AA-1']);
});

test('without storyIds grooming still loads every unestimated story', async () => {
  const res = await post('/sessions', {});
  expect((await loadRoom(res.body.code)).stories.map((s) => s.key)).toEqual(['AA-1']);
});

test('grooming rejects no stories, repeated stories and another team\'s stories', async () => {
  expect((await post('/sessions', { storyIds: [] })).status).toBe(400);
  expect((await post('/sessions', { storyIds: [ids['AA-1'], ids['AA-1']] })).status).toBe(400);
  const other = await services.teams.create('Other', 'fibonacci');
  const team = await services.teams.getOrThrow(other.teamId);
  const { stories } = await services.stories.importJira(team, [issue('BB-1', null)]);
  expect((await post('/sessions', { storyIds: [stories[0].id] })).status).toBe(400);
  expect((await post('/stories/order', { storyIds: [ids['AA-1'], stories[0].id] })).status).toBe(400);
});

test('retro hindsight covers the picked done stories; boss HP covers the sprint', async () => {
  const sprint = await post('/sprints', { source: 'jira', jiraSprintId: 7, name: 'S7', issues: ISSUES });
  const path = `/sprints/${sprint.body.sprintId}/retro`;
  const state = async (code: string) => services.retros.initialState(await services.sessions.getByCodeOrThrow(code));

  const picked = await state((await post(path, { storyIds: [ids['AA-4']] })).body.code);
  expect(picked.stories.map((s) => s.key)).toEqual(['AA-4']);
  expect(picked.boss).toMatchObject({ committed: 10, done: 5 });

  expect((await state((await post(path, {})).body.code)).stories.map((s) => s.key)).toEqual(['AA-3', 'AA-4']);
  expect((await state((await post(path, { storyIds: [] })).body.code)).stories).toEqual([]);
  expect((await post(path, { storyIds: [ids['AA-1']] })).status).toBe(400);
});

test('reordering a full or partial list keeps the rest in place; new stories go last', async () => {
  expect((await post('/stories/order', { storyIds: ['AA-4', 'AA-3', 'AA-2', 'AA-1'].map((k) => ids[k]) })).status).toBe(204);
  expect(await listKeys()).toEqual(['AA-4', 'AA-3', 'AA-2', 'AA-1']);
  await post('/stories/order', { storyIds: [ids['AA-1'], ids['AA-4']] });
  expect(await listKeys()).toEqual(['AA-1', 'AA-3', 'AA-2', 'AA-4']);
  await services.stories.importCsv(teamId, 'key,title\nC-1,New');
  expect(await listKeys()).toEqual(['AA-1', 'AA-3', 'AA-2', 'AA-4', 'C-1']);
});
