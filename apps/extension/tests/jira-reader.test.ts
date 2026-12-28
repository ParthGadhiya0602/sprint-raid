import { afterEach, expect, test, vi } from 'vitest';
import { JiraReader } from '../src/content/jira-reader';

const issue = (key: string, subtask = false) => ({
  key,
  fields: { summary: key, issuetype: { subtask }, status: { statusCategory: { key: 'done' } }, sp: 3 },
});

/** Serves the board configuration, then the given issue pages in order; returns the issue URLs requested. */
function stubJira(pages: object[]): string[] {
  const urls: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.endsWith('/configuration')) return Response.json({ estimation: { type: 'field', field: { fieldId: 'sp' } } });
    urls.push(url);
    const page = pages[urls.length - 1];
    if (!page) throw new Error('Read past the last page');
    return Response.json(page);
  });
  return urls;
}

afterEach(() => vi.unstubAllGlobals());

test('follows nextPageToken past short pages and skips sub-tasks', async () => {
  const urls = stubJira([
    { issues: [issue('A-1'), issue('A-2', true)], nextPageToken: 'a+b=', isLast: false },
    { issues: [], nextPageToken: 'c', isLast: false },
    { issues: [issue('A-3')] },
  ]);
  const issues = await new JiraReader().sprintIssues(7, 1);
  expect(issues.map((i) => i.key)).toEqual(['A-1', 'A-3']);
  expect(issues[0]).toMatchObject({ points: 3, statusCategory: 'done' });
  expect(urls[0]).toMatch(/^\/rest\/software\/1\.0\/sprint\/7\/issue\?/);
  expect(urls[0]).not.toContain('nextPageToken');
  expect(urls[1]).toContain('nextPageToken=a%2Bb%3D');
  expect(urls[2]).toContain('nextPageToken=c');
});

test('stops at isLast even when a token is present', async () => {
  const urls = stubJira([{ issues: [issue('A-1')], nextPageToken: 'x', isLast: true }]);
  expect(await new JiraReader().sprintIssues(7, 1)).toHaveLength(1);
  expect(urls).toHaveLength(1);
});

test('stops at 500 issues', async () => {
  const page = { issues: Array.from({ length: 50 }, (_, i) => issue(`A-${i + 1}`)), nextPageToken: 'more', isLast: false };
  const urls = stubJira(Array.from({ length: 11 }, () => page));
  expect(await new JiraReader().sprintIssues(7, 1)).toHaveLength(500);
  expect(urls).toHaveLength(10);
});
