import type { JiraIssuePayload } from './messages';

/** What the panel starts. Sync has no meeting and no story list. */
export type Activity = 'grooming' | 'retro' | 'sync';

/** A retro only looks back at finished work; grooming can take any story, e.g. to re-estimate it. */
export function canPick(activity: Activity, issue: JiraIssuePayload): boolean {
  return activity !== 'retro' || issue.statusCategory === 'done';
}

/** The stories ticked when the list opens. */
export function defaultPicks(activity: Activity, issues: JiraIssuePayload[]): Set<string> {
  const wanted = (i: JiraIssuePayload) =>
    activity === 'retro' ? i.statusCategory === 'done' : i.statusCategory !== 'done' && i.points === null;
  return new Set(issues.filter(wanted).map((i) => i.key));
}
