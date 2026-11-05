/** Issue shape sent to Sprint Raid; mirrors the server's jiraIssueSchema. */
export interface JiraIssuePayload {
  key: string;
  title: string;
  description: string;
  points: number | null;
  statusCategory: 'new' | 'indeterminate' | 'done';
}

export interface Pairing {
  /** Sprint Raid web origin, e.g. http://localhost:3100. The key is only ever sent here. */
  origin: string;
  teamId: string;
  key: string;
  teamName: string;
}

/** Content script -> service worker. */
export type ExtensionRequest =
  | { type: 'sr:pairing' }
  | { type: 'sr:importBacklog'; issues: JiraIssuePayload[] }
  | { type: 'sr:createSprint'; jiraSprintId: number; name: string; startsAt?: string; endsAt?: string; issues: JiraIssuePayload[] }
  | { type: 'sr:syncSprint'; jiraSprintId: number; issues: JiraIssuePayload[] };

/** Never carries the facilitator key: the Jira tab only needs the team name. */
export type ExtensionResponse = { ok: true; message: string; teamName?: string | null } | { ok: false; message: string; teamName?: undefined };
