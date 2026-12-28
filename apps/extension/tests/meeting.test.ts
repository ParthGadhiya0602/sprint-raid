import { afterEach, expect, test, vi } from 'vitest';
import { handle } from '../src/background/requests';
import { canPick, defaultPicks } from '../src/shared/meeting';
import type { JiraIssuePayload } from '../src/shared/messages';

const issue = (key: string, points: number | null, statusCategory: JiraIssuePayload['statusCategory']): JiraIssuePayload =>
  ({ key, title: key, description: '', points, statusCategory });
const ISSUES = [issue('AA-1', null, 'new'), issue('AA-2', 5, 'indeterminate'), issue('AA-3', null, 'done'), issue('AA-4', 3, 'done')];
const PAIRING = { origin: 'https://sr.test', teamId: 't1', key: 'k+1', teamName: 'Team' };
const SPRINT = { jiraSprintId: 7, name: 'S7', issues: ISSUES };

/** Fakes the server by "METHOD path"; returns the calls made and the tabs opened. */
function stub(routes: Record<string, unknown>, health: unknown = { ok: true, storyPicks: true }) {
  const calls: { route: string; body: any }[] = [];
  const tabs: string[] = [];
  vi.stubGlobal('chrome', { tabs: { create: async ({ url }: { url: string }) => void tabs.push(url) } });
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url === 'https://sr.test/api/health') return Response.json(health);
    const route = `${init.method} ${url.replace('https://sr.test/api/teams/t1', '')}`;
    calls.push({ route, body: init.body ? JSON.parse(String(init.body)) : undefined });
    return route in routes ? Response.json(routes[route]) : Response.json({ error: `No ${route}` }, { status: 400 });
  });
  return { calls, tabs };
}
afterEach(() => vi.unstubAllGlobals());

test('grooming ticks open stories without points and allows any; retro ticks and allows only done ones', () => {
  expect([...defaultPicks('grooming', ISSUES)]).toEqual(['AA-1']);
  expect([...defaultPicks('retro', ISSUES)]).toEqual(['AA-3', 'AA-4']);
  expect(ISSUES.map((i) => canPick('grooming', i))).toEqual([true, true, true, true]);
  expect(ISSUES.map((i) => canPick('retro', i))).toEqual([false, false, true, true]);
});

test('start grooming imports the picked stories, then opens a room with their ids', async () => {
  const { calls, tabs } = stub({
    'POST /stories/import-jira': { created: 1, updated: 0, stories: [{ key: 'AA-1', id: 'id1' }] },
    'POST /sessions': { code: 'ABC234' },
  });
  expect(await handle({ type: 'sr:startGrooming', issues: [ISSUES[0]] }, PAIRING)).toMatchObject({ ok: true });
  expect(calls[1]).toEqual({ route: 'POST /sessions', body: { storyIds: ['id1'] } });
  expect(tabs).toEqual(['https://sr.test/s/ABC234/host#key=k%2B1']);
});

const DETAIL = { stories: [{ storyId: 'id3', key: 'AA-3' }, { storyId: 'id4', key: 'AA-4' }] };

test('start retro syncs a known sprint in full and sends only the picked ids', async () => {
  const { calls, tabs } = stub({
    'GET /sprints': [{ id: 's1', jiraSprintId: 7 }],
    'POST /sprints/s1/jira-sync': {},
    'GET /sprints/s1': DETAIL,
    'POST /sprints/s1/retro': { code: 'ABC234' },
  });
  expect(await handle({ type: 'sr:startRetro', sprint: SPRINT, keys: ['AA-4'] }, PAIRING)).toMatchObject({ ok: true });
  expect(calls[1].body.issues).toHaveLength(4);
  expect(calls.at(-1)).toEqual({ route: 'POST /sprints/s1/retro', body: { storyIds: ['id4'] } });
  expect(tabs).toHaveLength(1);
});

test('start retro creates an unknown sprint first', async () => {
  const { calls } = stub({
    'GET /sprints': [],
    'POST /sprints': { sprintId: 's2' },
    'GET /sprints/s2': DETAIL,
    'POST /sprints/s2/retro': { code: 'ABC234' },
  });
  expect(await handle({ type: 'sr:startRetro', sprint: SPRINT, keys: [] }, PAIRING)).toMatchObject({ ok: true });
  expect(calls[1].body).toMatchObject({ source: 'jira', jiraSprintId: 7, name: 'S7' });
  expect(calls.at(-1)!.body).toEqual({ storyIds: [] });
});

test('a server error opens no tab', async () => {
  const { tabs } = stub({ 'POST /stories/import-jira': { stories: [] } });
  await expect(handle({ type: 'sr:startGrooming', issues: [ISSUES[0]] }, PAIRING)).rejects.toThrow('Sprint Raid said');
  expect(tabs).toEqual([]);
});

test('a server without story picking is refused before anything is written', async () => {
  const { calls, tabs } = stub({}, { ok: true, db: true });
  await expect(handle({ type: 'sr:startGrooming', issues: [ISSUES[0]] }, PAIRING)).rejects.toThrow('too old');
  await expect(handle({ type: 'sr:startRetro', sprint: SPRINT, keys: ['AA-4'] }, PAIRING)).rejects.toThrow('too old');
  expect(calls).toEqual([]);
  expect(tabs).toEqual([]);
});
