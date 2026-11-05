import type { Server } from 'socket.io';
import { RoomError, type RoomEvent } from '@sprint-raid/game';
import type { RosterService } from '../modules/roster/roster.service';
import type { SessionService } from '../modules/sessions/session.service';
import type { TeamService } from '../modules/teams/team.service';
import type { RetroHandlers } from './retro.handlers';
import type { RoomRegistry } from './room-registry';
import type { RoomService } from './room.service';
import type { Clock, FacilitatorAction, RoomSocket } from './room.types';

type Payload = Record<string, unknown>;

/** Socket events -> room service. Joins dispatch on the session kind; every handler reports failures back to the sender. */
export class RoomHandlers {
  constructor(
    private readonly io: Server,
    private readonly rooms: RoomService,
    private readonly registry: RoomRegistry,
    private readonly clock: Clock,
    private readonly roster: RosterService,
    private readonly teams: TeamService,
    private readonly sessions: SessionService,
    private readonly retro: RetroHandlers,
  ) {}

  register(): void {
    this.io.on('connection', (raw) => {
      const socket = raw as RoomSocket;
      this.on(socket, 'join', (p) => this.join(socket, p));
      this.on(socket, 'facilitator:join', (p) => this.facilitatorJoin(socket, p));
      this.on(socket, 'vote', (p) => this.asMember(socket, (memberId) => ({ type: 'vote', memberId, card: String(p.card) })));
      this.on(socket, 'clearVote', () => this.asMember(socket, (memberId) => ({ type: 'clearVote', memberId })));
      this.on(socket, 'hunter:risk', (p) => this.asMember(socket, (memberId) => ({ type: 'hunterRisk', memberId, text: String(p.text ?? '') })));
      this.on(socket, 'hunter:guess', (p) => this.asMember(socket, (memberId) => ({ type: 'hunterGuess', memberId, guessId: String(p.guessId) })));
      this.on(socket, 'fac:action', (p) => this.facilitatorAction(socket, p as unknown as FacilitatorAction));
      this.retro.attach(socket, (event, handler) => this.on(socket, event, handler));
      socket.on('disconnect', () => void this.disconnect(socket));
    });
  }

  /** RoomError goes back to the sender as `err`; anything unexpected is logged and reported generically. */
  private on(socket: RoomSocket, event: string, handler: (payload: Payload) => Promise<void>): void {
    socket.on(event, async (payload: unknown) => {
      try {
        await handler((payload ?? {}) as Payload);
      } catch (err) {
        if (err instanceof RoomError) {
          socket.emit('err', { message: err.message });
          return;
        }
        console.error(`[socket ${socket.id}] ${event} failed`, err);
        socket.emit('err', { message: 'Something went wrong' });
      }
    });
  }

  private async kindOf(code: string): Promise<'grooming' | 'retro'> {
    // Loaded rooms stay joinable for a while after ending, so reconnecting sockets get the final screen.
    if (this.registry.get(code)) return 'grooming';
    if (this.retro.isLoaded(code)) return 'retro';
    const session = await this.sessions.findByCode(code);
    if (!session || session.endedAt) throw new RoomError('Room not found or already ended');
    return session.kind;
  }

  private async join(socket: RoomSocket, { code: rawCode, memberId: rawMemberId }: Payload): Promise<void> {
    const code = String(rawCode ?? '').toUpperCase();
    const memberId = String(rawMemberId ?? '');
    if ((await this.kindOf(code)) === 'retro') return this.retro.join(socket, code, memberId);
    await this.registry.run(code, async () => {
      const room = await this.rooms.load(code);
      const member = await this.roster.findMember(room.facilitatorSocketKey, memberId);
      if (!member) throw new RoomError('Pick your name from the team roster');
      const holder = this.registry.socketFor(code, memberId);
      if (holder && holder !== socket.id && this.io.sockets.sockets.get(holder)?.connected) {
        throw new RoomError('This name is already in the game on another device');
      }
      this.registry.bindMember(code, memberId, socket.id);
      socket.data = { kind: 'grooming', code, memberId, isFacilitator: false };
      await socket.join(code);
      await this.rooms.apply(code, { type: 'join', memberId, name: member.name });
    });
  }

  private async facilitatorJoin(socket: RoomSocket, { code: rawCode, teamId, key }: Payload): Promise<void> {
    const code = String(rawCode ?? '').toUpperCase();
    if ((await this.kindOf(code)) === 'retro') return this.retro.facilitatorJoin(socket, code, String(teamId), String(key ?? ''));
    await this.registry.run(code, async () => {
      const room = await this.rooms.load(code);
      const valid = room.facilitatorSocketKey === String(teamId)
        && (await this.teams.verifyFacilitator(String(teamId), String(key ?? '')));
      if (!valid) throw new RoomError('Facilitator key not valid for this room');
      socket.data = { kind: 'grooming', code, isFacilitator: true };
      await socket.join(code);
      await this.rooms.broadcast(code);
    });
  }

  private async asMember(socket: RoomSocket, toEvent: (memberId: string) => RoomEvent): Promise<void> {
    const { kind, code, memberId } = socket.data;
    if (kind !== 'grooming' || !code || !memberId) throw new RoomError('Join the room first');
    await this.registry.run(code, () => this.rooms.apply(code, toEvent(memberId)));
  }

  private async facilitatorAction(socket: RoomSocket, action: FacilitatorAction): Promise<void> {
    const { kind, code, isFacilitator } = socket.data;
    if (kind !== 'grooming' || !code || !isFacilitator) throw new RoomError('Facilitator only');
    const event = this.toRoomEvent(action);
    await this.registry.run(code, () => this.rooms.apply(code, event));
  }

  private async disconnect(socket: RoomSocket): Promise<void> {
    const { kind, code, memberId } = socket.data;
    if (!code || !memberId) return;
    try {
      if (kind === 'retro') return await this.retro.disconnect(socket);
      await this.registry.run(code, async () => {
        if (this.registry.socketFor(code, memberId) !== socket.id) return; // replaced by a newer socket
        this.registry.unbindMember(code, memberId);
        if (this.registry.get(code)) await this.rooms.apply(code, { type: 'disconnect', memberId });
      });
    } catch (err) {
      // The socket is gone; nobody to report to.
      console.error(`[room ${code}] disconnect of ${memberId} failed`, err);
    }
  }

  private toRoomEvent(action: FacilitatorAction): RoomEvent {
    switch (action?.type) {
      case 'startStory': return { type: 'startStory', storyIdx: Number(action.storyIdx), rng: this.clock.rng };
      case 'startShowdown': return { type: 'startShowdown', now: this.clock.now(), rng: this.clock.rng };
      case 'nextSpeaker': return { type: 'nextSpeaker', now: this.clock.now() };
      case 'agree': return { type: 'agree', points: String(action.points) };
      case 'endSession': return { type: 'endSession', riskWasReal: !!action.riskWasReal };
      case 'reveal':
      case 'endShowdown':
      case 'park':
      case 'openHunterGuess':
        return { type: action.type };
      default:
        throw new RoomError('Unknown action');
    }
  }
}
