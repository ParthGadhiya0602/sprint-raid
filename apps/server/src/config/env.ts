import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4100),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  WEB_ORIGIN: z.string().default('http://localhost:3100'),
});

export type Env = z.infer<typeof schema>;

/** Parsed once at startup; a bad value fails fast with a clear message. */
export const env: Env = schema.parse(process.env);
