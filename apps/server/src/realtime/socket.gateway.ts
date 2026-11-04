import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import type { RosterService } from '../modules/roster/roster.service';
import type { SessionService } from '../modules/sessions/session.service';
import type { StoryService } from '../modules/stories/story.service';
import type { TeamService } from '../modules/teams/team.service';
import { RoomRegistry } from './room-registry';
import { RoomHandlers } from './room.handlers';
import { RoomService } from './room.service';
import type { Clock } from './room.types';

export interface GatewayServices {
  teams: TeamService;
  roster: RosterService;
  stories: StoryService;
  sessions: SessionService;
}

/** Socket.IO server with the room layer attached. */
export class SocketGateway {
  readonly io: Server;

  constructor(httpServer: HttpServer, corsOrigin: string, services: GatewayServices, clock: Clock = { rng: Math.random, now: Date.now }) {
    this.io = new Server(httpServer, { cors: { origin: corsOrigin } });
    const registry = new RoomRegistry();
    const rooms = new RoomService(this.io, registry, clock, services.sessions, services.stories);
    new RoomHandlers(this.io, rooms, registry, clock, services.roster, services.teams).register();
  }

  close(): Promise<void> {
    return this.io.close();
  }
}
