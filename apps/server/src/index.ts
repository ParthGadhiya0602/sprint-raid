import { loadEnv } from './config/env';
import { Container } from './container';
import { SprintRaidServer } from './server';

async function main(): Promise<void> {
  let server: SprintRaidServer | undefined;
  try {
    server = new SprintRaidServer(new Container(loadEnv()));
    await server.start();
  } catch (err) {
    console.error('Failed to start Sprint Raid server:', err instanceof Error ? err.message : err);
    await server?.stop().catch(() => {});
    process.exit(1);
  }

  const shutdown = async (signal: string) => {
    console.log(`${signal} received, shutting down`);
    try {
      await server.stop();
      process.exit(0);
    } catch (err) {
      console.error('Shutdown failed', err);
      process.exit(1);
    }
  };
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));
}

void main();
