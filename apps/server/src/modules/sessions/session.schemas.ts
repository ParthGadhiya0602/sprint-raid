import { z } from 'zod';
import { storyIdsSchema } from '../stories/story.schemas';

export const createSessionBody = z.object({
  threshold: z.number('Threshold must be a number').int().min(0).max(6, 'Threshold must be 0-6').default(2),
  storyIds: storyIdsSchema.min(1, 'Pick at least one story').optional(),
});
