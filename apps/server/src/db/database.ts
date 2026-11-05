import postgres from 'postgres';

export type Sql = postgres.Sql;
/** The pool or an open transaction: repository methods that may join a caller's transaction take this. */
export type Executor = postgres.Sql | postgres.TransactionSql;

/** Owns the Postgres connection pool. One instance per process. */
export class Database {
  readonly sql: Sql;

  constructor(url: string) {
    this.sql = postgres(url, { onnotice: () => {} });
  }

  async ping(): Promise<boolean> {
    try {
      await this.sql`select 1`;
      return true;
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    await this.sql.end({ timeout: 5 });
  }
}
