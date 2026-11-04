import { z } from 'zod';

export const createTeamBody = z.object({
  name: z.string('Team name is required').trim().min(1, 'Team name is required').max(80, 'Team name: max 80 characters'),
  scaleId: z.enum(['fibonacci', 'tshirt'], 'Unknown scale').default('fibonacci'),
});
