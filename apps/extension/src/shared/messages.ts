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

/** A whole Jira sprint; the body of Sprint Raid's "create sprint from Jira". */
export interface JiraSprintPayload {
  jiraSprintId: number;
  name: string;
  startsAt?: string;
  endsAt?: string;
  issues: JiraIssuePayload[];
}

/** Content script -> service worker. */
export type ExtensionRequest =
  | { type: 'sr:pairing' }
  | { type: 'sr:importBacklog'; issues: JiraIssuePayload[] }
  /** Only the picked stories. */
  | { type: 'sr:startGrooming'; issues: JiraIssuePayload[] }
  /** The whole sprint, so boss HP is right; `keys` are the stories for the hindsight vote. */
  | { type: 'sr:startRetro'; sprint: JiraSprintPayload; keys: string[] }
  | { type: 'sr:createSprint'; sprint: JiraSprintPayload }
  | { type: 'sr:syncSprint'; jiraSprintId: number; issues: JiraIssuePayload[] };

/** Never carries the facilitator key: the Jira tab only needs the team name. */
export type ExtensionResponse = { ok: true; message: string; teamName?: string | null } | { ok: false; message: string; teamName?: undefined };
