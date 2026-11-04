import postgres from 'postgres';
import { env } from '../config/env';

export const sql = postgres(env.DATABASE_URL, { onnotice: () => {} });
export type Sql = typeof sql;
