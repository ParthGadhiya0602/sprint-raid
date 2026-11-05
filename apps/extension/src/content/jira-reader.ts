import type { JiraIssuePayload } from '../shared/messages';
import { adfToText } from './adf-to-text';

export interface JiraSprint { id: number; name: string; state: 'active' | 'future' | 'closed'; startDate?: string; endDate?: string }

const PAGE_SIZE = 50;
const MAX_ISSUES = 500;
const STORY_POINT_FIELD_NAMES = ['story points', 'story point estimate'];

/**
 * The only code that talks to Jira. Runs in the content script on the Jira tab, so requests are
 * same-origin and use the person's own Jira session. Sprint Raid is read-only for Jira:
 * any method other than GET is refused before a request is made.
 */
export class JiraReader {
  private spField: Promise<string | null> | null = null;

  async request<T>(method: string, path: string): Promise<T> {
    if (method.toUpperCase() !== 'GET') throw new Error('Sprint Raid is read-only for Jira');
    if (!path.startsWith('/rest/')) throw new Error('Only Jira REST paths can be read');
    const res = await fetch(path, { method: 'GET', credentials: 'same-origin', headers: { accept: 'application/json' } });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const message = body?.errorMessages?.[0] ?? (res.status === 401 ? 'you are not signed in to Jira' : `HTTP ${res.status}`);
      throw new Error(`Jira said: ${message}`);
    }
    return body as T;
  }

  /** The id of the story points field, detected once per page. */
  storyPointsField(): Promise<string | null> {
    this.spField ??= this.request<{ id: string; name: string }[]>('GET', '/rest/api/3/field').then((fields) => {
      for (const name of STORY_POINT_FIELD_NAMES) {
        const hit = fields.find((f) => f.name.toLowerCase() === name);
        if (hit) return hit.id;
      }
      return null;
    });
    return this.spField;
  }

  async sprints(boardId: number): Promise<JiraSprint[]> {
    const res = await this.request<{ values: JiraSprint[] }>('GET', `/rest/agile/1.0/board/${boardId}/sprint?state=active,future&maxResults=50`);
    return res.values;
  }

  /** Sprint issues without sub-tasks, mapped to the Sprint Raid payload. */
  async sprintIssues(sprintId: number): Promise<JiraIssuePayload[]> {
    const sp = await this.storyPointsField();
    const fields = ['summary', 'description', 'status', 'issuetype', ...(sp ? [sp] : [])].join(',');
    const issues: JiraIssuePayload[] = [];
    for (let startAt = 0; issues.length < MAX_ISSUES; startAt += PAGE_SIZE) {
      const page = await this.request<{ issues: JiraIssue[]; total: number }>(
        'GET',
        `/rest/agile/1.0/sprint/${sprintId}/issue?fields=${fields}&startAt=${startAt}&maxResults=${PAGE_SIZE}`,
      );
      for (const i of page.issues) {
        if (i.fields.issuetype?.subtask) continue;
        const points = sp ? i.fields[sp] : null;
        issues.push({
          key: i.key,
          title: String(i.fields.summary ?? '').trim().slice(0, 255) || i.key,
          description: adfToText(i.fields.description),
          points: typeof points === 'number' && points >= 0 ? points : null,
          statusCategory: i.fields.status?.statusCategory?.key ?? 'new',
        });
      }
      if (page.issues.length < PAGE_SIZE || startAt + PAGE_SIZE >= page.total) break;
    }
    return issues.slice(0, MAX_ISSUES);
  }
}

interface JiraIssue {
  key: string;
  fields: Record<string, any> & {
    summary?: string;
    description?: unknown;
    issuetype?: { subtask?: boolean };
    status?: { statusCategory?: { key: JiraIssuePayload['statusCategory'] } };
  };
}
