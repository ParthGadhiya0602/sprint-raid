import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from '../config/env';
import { RoomRegistry } from './room-registry';
import { registerRoomHandlers } from './room.handlers';
import { RoomService } from './room.service';
import type { Clock } from './room.types';

export function createSocketServer(httpServer: HttpServer, clock: Clock = { rng: Math.random, now: Date.now }) {
  const io = new Server(httpServer, { cors: { origin: env.WEB_ORIGIN } });
  const registry = new RoomRegistry();
  registerRoomHandlers(io, new RoomService(io, registry, clock), registry, clock);
  return io;
}
