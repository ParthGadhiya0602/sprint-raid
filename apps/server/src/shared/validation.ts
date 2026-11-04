import type { z } from 'zod';
import { BadRequestError } from './http-errors';

/** Parses untrusted input; the first issue becomes a 400 message. */
export function parseOrThrow<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) throw new BadRequestError(result.error.issues[0]?.message ?? 'Invalid request');
  return result.data;
}
