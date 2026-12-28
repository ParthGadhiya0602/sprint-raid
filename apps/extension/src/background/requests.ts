import type { ExtensionRequest, ExtensionResponse, JiraSprintPayload, Pairing } from '../shared/messages';

type SprintProgress = { id: string; done: number; committed: number; doneCount: number; storyCount: number };

/** Calls the paired Sprint Raid server. The facilitator key is only ever sent to the paired origin. */
class SprintRaidClient {
  constructor(private readonly pairing: Pairing) {}

  async call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const { origin, teamId, key } = this.pairing;
    let res: Response;
    try {
      res = await fetch(`${origin}/api/teams/${teamId}${path}`, {
        method,
        // Custom headers survive cross-origin redirects; refuse redirects so the key stays on the paired origin.
        redirect: 'error',
        headers: { 'content-type': 'application/json', 'x-facilitator-key': key },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new Error(`Sprint Raid is not reachable at ${origin}`);
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`Sprint Raid said: ${data?.error ?? `HTTP ${res.status}`}`);
    return data as T;
  }

  /** A server from before story picking ignores the picked ids, so stop before anything is written. */
  async requireStoryPicks(): Promise<void> {
    const { origin } = this.pairing;
    const res = await fetch(`${origin}/api/health`, { redirect: 'error' }).catch(() => null);
    const health = res?.ok ? await res.json().catch(() => null) : null;
    if (!health?.ok) throw new Error(`Sprint Raid is not reachable at ${origin}`);
    if (!health.storyPicks) throw new Error('This Sprint Raid server is too old to start a meeting from Jira: update the server, then try again');
  }

  async findSprintId(jiraSprintId: number): Promise<string | null> {
    const sprints = await this.call<{ id: string; jiraSprintId: number | null }[]>('GET', '/sprints');
    return sprints.find((s) => s.jiraSprintId === jiraSprintId)?.id ?? null;
  }

  async createSprint(s: JiraSprintPayload): Promise<string> {
    const { sprintId } = await this.call<{ sprintId: string }>('POST', '/sprints', { source: 'jira', ...s });
    return sprintId;
  }

  syncSprint(sprintId: string, issues: JiraSprintPayload['issues']): Promise<SprintProgress> {
    return this.call('POST', `/sprints/${sprintId}/jira-sync`, { issues });
  }
}

/** The host screen reads the key from the fragment, stores it and strips it from the address bar. */
async function openHost({ origin, key }: Pairing, code: string): Promise<void> {
  await chrome.tabs.create({ url: `${origin}/s/${code}/host#key=${encodeURIComponent(key)}` });
}

export async function handle(req: ExtensionRequest, pairing: Pairing | null): Promise<ExtensionResponse> {
  if (req.type === 'sr:pairing') return { ok: true, message: '', teamName: pairing?.teamName ?? null };
  if (!pairing) return { ok: false, message: 'Not paired: open the extension and paste your facilitator link' };
  const api = new SprintRaidClient(pairing);

  switch (req.type) {
    case 'sr:startGrooming': {
      await api.requireStoryPicks();
      const { stories } = await api.call<{ stories: { key: string; id: string }[] }>('POST', '/stories/import-jira', { issues: req.issues });
      const { code } = await api.call<{ code: string }>('POST', '/sessions', { storyIds: stories.map((s) => s.id) });
      await openHost(pairing, code);
      return { ok: true, message: `Grooming room ${code} opened with ${stories.length} ${stories.length === 1 ? 'story' : 'stories'}` };
    }
    case 'sr:startRetro': {
      await api.requireStoryPicks();
      const existing = await api.findSprintId(req.sprint.jiraSprintId);
      if (existing) await api.syncSprint(existing, req.sprint.issues);
      const sprintId = existing ?? (await api.createSprint(req.sprint));
      const picked = new Set(req.keys);
      const { stories } = await api.call<{ stories: { storyId: string; key: string | null }[] }>('GET', `/sprints/${sprintId}`);
      const storyIds = stories.filter((s) => s.key !== null && picked.has(s.key)).map((s) => s.storyId);
      const { code } = await api.call<{ code: string }>('POST', `/sprints/${sprintId}/retro`, { storyIds });
      await openHost(pairing, code);
      return { ok: true, message: `Retro room ${code} opened with ${storyIds.length} ${storyIds.length === 1 ? 'story' : 'stories'}` };
    }
    case 'sr:importBacklog': {
      const r = await api.call<{ created: number; updated: number }>('POST', '/stories/import-jira', { issues: req.issues });
      return { ok: true, message: `Sent to ${pairing.teamName}: ${r.created} new, ${r.updated} updated` };
    }
    case 'sr:createSprint': {
      await api.createSprint(req.sprint);
      return { ok: true, message: `Sprint "${req.sprint.name}" created in Sprint Raid with ${req.sprint.issues.length} stories` };
    }
    case 'sr:syncSprint': {
      const sprintId = await api.findSprintId(req.jiraSprintId);
      if (!sprintId) return { ok: false, message: 'This sprint is not in Sprint Raid yet: use "Create Sprint Raid sprint" first' };
      const s = await api.syncSprint(sprintId, req.issues);
      return { ok: true, message: `Synced: ${s.doneCount}/${s.storyCount} stories done, ${s.done}/${s.committed} HP` };
    }
  }
}
