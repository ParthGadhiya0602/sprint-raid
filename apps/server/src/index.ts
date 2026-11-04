import { buildServer } from './app';
import { migrate } from './db/client';

async function main() {
  await migrate();
  const { app } = await buildServer();
  const port = Number(process.env.PORT ?? 4100);
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`Sprint Raid server on http://localhost:${port}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
