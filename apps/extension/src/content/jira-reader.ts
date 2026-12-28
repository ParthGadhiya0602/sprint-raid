import type { JiraIssuePayload } from '../shared/messages';
import { adfToText } from './adf-to-text';

export interface JiraSprint { id: number; name: string; state: 'active' | 'future' | 'closed'; startDate?: string; endDate?: string }

const PAGE_SIZE = 50;
const MAX_ISSUES = 500;
const RECENT_CLOSED_SPRINTS = 3;
const STORY_POINT_FIELD_NAMES = ['story point estimate', 'story points'];
const STATUS_CATEGORIES = new Set<string>(['new', 'indeterminate', 'done']);

/**
 * The only code that talks to Jira. Runs in the content script on the Jira tab, so requests are
 * same-origin and use the person's own Jira session. Sprint Raid is read-only for Jira:
 * any method other than GET is refused before a request is made.
 */
export class JiraReader {
  private readonly spFields = new Map<number, Promise<string | null>>();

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

  /**
   * The story points field for a board: the board's own estimation field when it uses one,
   * else a field named "Story point estimate" or "Story Points". Cached per board; failures are not cached.
   */
  storyPointsField(boardId: number): Promise<string | null> {
    let cached = this.spFields.get(boardId);
    if (!cached) {
      cached = this.detectStoryPointsField(boardId).catch((err: unknown) => {
        this.spFields.delete(boardId);
        throw err;
      });
      this.spFields.set(boardId, cached);
    }
    return cached;
  }

  private async detectStoryPointsField(boardId: number): Promise<string | null> {
    const config = await this.request<{ estimation?: { type?: string; field?: { fieldId?: string } } }>(
      'GET', `/rest/agile/1.0/board/${boardId}/configuration`,
    );
    if (config.estimation?.type === 'field' && config.estimation.field?.fieldId) return config.estimation.field.fieldId;
    const fields = await this.request<{ id: string; name: string }[]>('GET', '/rest/api/3/field');
    for (const name of STORY_POINT_FIELD_NAMES) {
      const hit = fields.find((f) => f.name.toLowerCase() === name);
      if (hit) return hit.id;
    }
    return null;
  }

  /** Active and future sprints, plus the most recently closed ones (teams often complete the sprint before the retro). */
  async sprints(boardId: number): Promise<JiraSprint[]> {
    const open = await this.request<{ values: JiraSprint[] }>('GET', `/rest/agile/1.0/board/${boardId}/sprint?state=active,future&maxResults=50`);
    const closed: JiraSprint[] = [];
    // The agile API lists closed sprints oldest first, so page to the end (capped) and keep the newest few.
    for (let startAt = 0, page = 0; page < 10; startAt += PAGE_SIZE, page++) {
      const res = await this.request<{ values: JiraSprint[]; isLast?: boolean }>(
        'GET', `/rest/agile/1.0/board/${boardId}/sprint?state=closed&startAt=${startAt}&maxResults=${PAGE_SIZE}`,
      );
      closed.push(...res.values);
      if (res.isLast !== false || res.values.length === 0) break;
    }
    const recent = closed.sort((x, y) => (y.endDate ?? '').localeCompare(x.endDate ?? '')).slice(0, RECENT_CLOSED_SPRINTS);
    return [...open.values, ...recent];
  }

  /** Sprint issues without sub-tasks, mapped to the Sprint Raid payload. */
  async sprintIssues(sprintId: number, boardId: number): Promise<JiraIssuePayload[]> {
    const sp = await this.storyPointsField(boardId);
    const fields = ['summary', 'description', 'status', 'issuetype', ...(sp ? [sp] : [])].join(',');
    const issues: JiraIssuePayload[] = [];
    let token: string | null | undefined;
    do {
      const next = token ? `&nextPageToken=${encodeURIComponent(token)}` : '';
      const page = await this.request<{ issues: JiraIssue[]; nextPageToken?: string | null; isLast?: boolean }>(
        'GET',
        `/rest/software/1.0/sprint/${sprintId}/issue?fields=${fields}&maxResults=${PAGE_SIZE}${next}`,
      );
      for (const i of page.issues) {
        if (i.fields.issuetype?.subtask) continue;
        const points = sp ? i.fields[sp] : null;
        issues.push({
          key: i.key,
          title: String(i.fields.summary ?? '').trim().slice(0, 255) || i.key,
          description: adfToText(i.fields.description),
          points: typeof points === 'number' && points >= 0 ? points : null,
          statusCategory: JiraReader.category(i.fields.status?.statusCategory?.key),
        });
      }
      // Jira may return short pages before the end, so only the token and isLast say when to stop.
      token = page.isLast ? null : page.nextPageToken;
    } while (token && issues.length < MAX_ISSUES);
    return issues.slice(0, MAX_ISSUES);
  }

  /** Jira's "No category" status reports key "undefined"; anything unknown counts as not started. */
  private static category(key: string | undefined): JiraIssuePayload['statusCategory'] {
    return key && STATUS_CATEGORIES.has(key) ? (key as JiraIssuePayload['statusCategory']) : 'new';
  }
}

interface JiraIssue {
  key: string;
  fields: Record<string, any> & {
    summary?: string;
    description?: unknown;
    issuetype?: { subtask?: boolean };
    status?: { statusCategory?: { key?: string } };
  };
}
