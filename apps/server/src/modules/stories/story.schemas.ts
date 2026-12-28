import { z } from 'zod';

export const MAX_JIRA_ISSUES = 500;

export const jiraIssueSchema = z.object({
  key: z.string().regex(/^[A-Z][A-Z0-9_]+-\d+$/, 'Issue key looks wrong'),
  title: z.string().trim().min(1, 'Issue title is empty').max(255, 'Issue title: max 255 characters'),
  description: z.string().max(4000, 'Issue description: max 4000 characters').default(''),
  points: z.number().nonnegative().max(1000).nullable(),
  statusCategory: z.enum(['new', 'indeterminate', 'done']),
});

export const jiraIssuesSchema = z
  .array(jiraIssueSchema)
  .min(1, 'No issues to import')
  .max(MAX_JIRA_ISSUES, `Max ${MAX_JIRA_ISSUES} issues per import`);

/** Story ids in the order the facilitator chose. */
const storyIdList = (max: number) =>
  z.array(z.uuid('Unknown story')).max(max, `Max ${max} stories`).refine((ids) => new Set(ids).size === ids.length, 'Each story can be listed once');

export const storyIdsSchema = storyIdList(MAX_JIRA_ISSUES);
export const storyOrderBody = z.object({ storyIds: storyIdList(5000).min(1, 'No stories to order') });

export const importJiraBody = z.object({ issues: jiraIssuesSchema });

export type JiraIssuePayload = z.infer<typeof jiraIssueSchema>;
