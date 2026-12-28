import { z } from 'zod';
import { jiraIssuesSchema, storyIdsSchema } from '../stories/story.schemas';

const name = z.string('Sprint name is required').trim().min(1, 'Sprint name is required').max(120, 'Sprint name: max 120 characters');
const date = (label: string) => z.coerce.date(`${label} is not a valid date`);

export const createManualSprintBody = z
  .object({
    source: z.literal('manual'),
    name,
    startsAt: date('Start date'),
    endsAt: date('End date'),
    storyIds: z.array(z.uuid('Unknown story')).min(1, 'Pick at least one story').max(200, 'Max 200 stories per sprint'),
  })
  .refine((b) => b.endsAt > b.startsAt, 'The end date must be after the start date');

export const createJiraSprintBody = z.object({
  source: z.literal('jira'),
  jiraSprintId: z.number().int().positive(),
  name,
  startsAt: date('Start date').optional(),
  endsAt: date('End date').optional(),
  issues: jiraIssuesSchema,
});

export const createSprintBody = z.union([createManualSprintBody, createJiraSprintBody], 'Unknown sprint source');
export const setDoneBody = z.object({ done: z.boolean('done must be true or false') });
export const startRetroBody = z.object({ storyIds: storyIdsSchema.optional() });
export const jiraSyncBody = z.object({ issues: jiraIssuesSchema });

export type CreateManualSprint = z.infer<typeof createManualSprintBody>;
export type CreateJiraSprint = z.infer<typeof createJiraSprintBody>;
