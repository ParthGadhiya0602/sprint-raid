import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // DB tests share one test database and reset its schema per file.
    fileParallelism: false,
    env: {
      DATABASE_URL: process.env.DATABASE_URL_TEST ?? 'postgres://sr:sr@localhost:5433/sprint_raid_test',
    },
  },
});
