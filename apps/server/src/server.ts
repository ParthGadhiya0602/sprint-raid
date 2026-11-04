import { createServer, type Server as HttpServer } from 'node:http';
import { App } from './app';
import type { Container } from './container';
import { Migrator } from './db/migrator';
import { SocketGateway } from './realtime/socket.gateway';

/** HTTP + Socket.IO server lifecycle. */
export class SprintRaidServer {
  private readonly http: HttpServer;
  private readonly gateway: SocketGateway;

  constructor(private readonly container: Container) {
    this.http = createServer(new App(container).express);
    this.gateway = new SocketGateway(this.http, container.env.WEB_ORIGIN, container.services);
  }

  async start(): Promise<void> {
    const applied = await new Migrator(this.container.db).run();
    if (applied.length) console.log(`Applied migrations: ${applied.join(', ')}`);
    const { PORT } = this.container.env;
    await new Promise<void>((resolve, reject) => {
      this.http.once('error', reject);
      this.http.listen(PORT, '0.0.0.0', () => resolve());
    });
    console.log(`Sprint Raid server on http://localhost:${PORT}`);
  }

  async stop(): Promise<void> {
    await this.gateway.close(); // also closes the HTTP server
    await this.container.db.close();
  }
}
