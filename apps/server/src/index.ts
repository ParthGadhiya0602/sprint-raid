import { buildServer } from './app';
import { migrate } from './db/client';

async function main() {
  await migrate();
  const { server } = buildServer();
  const port = Number(process.env.PORT ?? 4100);
  server.listen(port, '0.0.0.0', () => console.log(`Sprint Raid server on http://localhost:${port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
