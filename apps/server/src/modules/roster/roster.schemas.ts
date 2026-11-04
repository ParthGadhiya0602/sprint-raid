import { z } from 'zod';

export const addMemberBody = z.object({
  name: z.string('Name is required').trim().min(1, 'Name is required').max(40, 'Name: max 40 characters'),
});
