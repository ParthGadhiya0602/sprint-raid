import { createServer } from 'node:http';
import { createApp } from './app';
import { createSocketServer } from './realtime/socket';

/** HTTP server with the Express app and Socket.IO attached; not yet listening. */
export function createHttpServer() {
  const app = createApp();
  const server = createServer(app);
  const io = createSocketServer(server);
  return { app, server, io };
}
