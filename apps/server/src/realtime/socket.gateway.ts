import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import type { RetroService } from '../modules/retro/retro.service';
import type { RosterService } from '../modules/roster/roster.service';
import type { SessionService } from '../modules/sessions/session.service';
import type { StoryService } from '../modules/stories/story.service';
import type { TeamService } from '../modules/teams/team.service';
import type { RetroState } from '@sprint-raid/game';
import { RetroHandlers } from './retro.handlers';
import { RetroRoomService } from './retro.service';
import { RoomRegistry } from './room-registry';
import { RoomHandlers } from './room.handlers';
import { RoomService } from './room.service';
import type { Clock } from './room.types';

export interface GatewayServices {
  teams: TeamService;
  roster: RosterService;
  stories: StoryService;
  sessions: SessionService;
  retros: RetroService;
}

/** Socket.IO server with the room layer attached. */
export class SocketGateway {
  readonly io: Server;

  constructor(httpServer: HttpServer, corsOrigin: string, services: GatewayServices, clock: Clock = { rng: Math.random, now: Date.now }) {
    this.io = new Server(httpServer, { cors: { origin: corsOrigin } });
    const registry = new RoomRegistry();
    const rooms = new RoomService(this.io, registry, clock, services.sessions, services.stories);
    const retroRegistry = new RoomRegistry<RetroState>();
    const retros = new RetroRoomService(this.io, retroRegistry, services.sessions, services.retros);
    const retroHandlers = new RetroHandlers(this.io, retros, retroRegistry, services.roster, services.teams);
    new RoomHandlers(this.io, rooms, registry, clock, services.roster, services.teams, services.sessions, retroHandlers).register();
  }

  close(): Promise<void> {
    return this.io.close();
  }
}
