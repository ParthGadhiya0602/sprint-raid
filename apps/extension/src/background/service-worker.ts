import type { ExtensionRequest, ExtensionResponse, Pairing } from '../shared/messages';
import { PairingStore } from '../shared/pairing';

const pairings = new PairingStore();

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
}

async function handle(req: ExtensionRequest): Promise<ExtensionResponse> {
  const pairing = await pairings.get();
  if (req.type === 'sr:pairing') return { ok: true, message: '', teamName: pairing?.teamName ?? null };
  if (!pairing) return { ok: false, message: 'Not paired: open the extension and paste your facilitator link' };
  const api = new SprintRaidClient(pairing);

  switch (req.type) {
    case 'sr:importBacklog': {
      const r = await api.call<{ created: number; updated: number }>('POST', '/stories/import-jira', { issues: req.issues });
      return { ok: true, message: `Sent to ${pairing.teamName}: ${r.created} new, ${r.updated} updated` };
    }
    case 'sr:createSprint': {
      await api.call('POST', '/sprints', {
        source: 'jira',
        jiraSprintId: req.jiraSprintId,
        name: req.name,
        startsAt: req.startsAt,
        endsAt: req.endsAt,
        issues: req.issues,
      });
      return { ok: true, message: `Sprint "${req.name}" created in Sprint Raid with ${req.issues.length} stories` };
    }
    case 'sr:syncSprint': {
      const sprints = await api.call<{ id: string; jiraSprintId: number | null }[]>('GET', '/sprints');
      const sprint = sprints.find((s) => s.jiraSprintId === req.jiraSprintId);
      if (!sprint) return { ok: false, message: 'This sprint is not in Sprint Raid yet: use "Create Sprint Raid sprint" first' };
      const s = await api.call<{ done: number; committed: number; doneCount: number; storyCount: number }>(
        'POST', `/sprints/${sprint.id}/jira-sync`, { issues: req.issues },
      );
      return { ok: true, message: `Synced: ${s.doneCount}/${s.storyCount} stories done, ${s.done}/${s.committed} HP` };
    }
  }
}

chrome.runtime.onMessage.addListener((req: ExtensionRequest, sender, sendResponse) => {
  // Only this extension's own content scripts and popup may ask.
  if (sender.id !== chrome.runtime.id) return false;
  handle(req)
    .then(sendResponse)
    .catch((err: unknown) => sendResponse({ ok: false, message: err instanceof Error ? err.message : 'Something went wrong' }));
  return true; // async response
});
