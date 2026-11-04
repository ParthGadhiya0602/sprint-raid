import { env } from './config/env';
import { migrate } from './db/migrate';
import { createHttpServer } from './server';

async function main() {
  await migrate();
  const { server } = createHttpServer();
  server.listen(env.PORT, '0.0.0.0', () => console.log(`Sprint Raid server on http://localhost:${env.PORT}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
