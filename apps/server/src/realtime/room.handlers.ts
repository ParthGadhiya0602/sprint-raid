import type { Server } from 'socket.io';
import { RoomError, type RoomEvent } from '@sprint-raid/game';
import * as rosterService from '../modules/roster/roster.service';
import * as teamService from '../modules/teams/team.service';
import type { RoomRegistry } from './room-registry';
import type { RoomService } from './room.service';
import type { Clock, FacilitatorAction, RoomSocket } from './room.types';

type Payload = Record<string, unknown>;

/** Wraps a handler: RoomError goes back to the sender, anything else is logged. */
function on(socket: RoomSocket, event: string, fn: (payload: Payload) => Promise<void>) {
  socket.on(event, (payload: unknown) => {
    fn((payload ?? {}) as Payload).catch((err) => {
      if (err instanceof RoomError) return void socket.emit('err', { message: err.message });
      console.error(event, err);
      socket.emit('err', { message: 'Something went wrong' });
    });
  });
}

function requireMember(socket: RoomSocket) {
  const { code, memberId } = socket.data;
  if (!code || !memberId) throw new RoomError('Join the room first');
  return { code, memberId };
}

function toRoomEvent(action: FacilitatorAction, clock: Clock): RoomEvent {
  switch (action.type) {
    case 'startStory': return { type: 'startStory', storyIdx: Number(action.storyIdx), rng: clock.rng };
    case 'startShowdown': return { type: 'startShowdown', now: clock.now(), rng: clock.rng };
    case 'nextSpeaker': return { type: 'nextSpeaker', now: clock.now() };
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

export function registerRoomHandlers(io: Server, rooms: RoomService, registry: RoomRegistry, clock: Clock) {
  io.on('connection', (raw) => {
    const socket = raw as RoomSocket;

    on(socket, 'join', async ({ code: rawCode, memberId: rawMemberId }) => {
      const code = String(rawCode ?? '').toUpperCase();
      const memberId = String(rawMemberId ?? '');
      await registry.run(code, async () => {
        const room = await rooms.load(code);
        const member = await rosterService.findMember(room.facilitatorSocketKey, memberId);
        if (!member) throw new RoomError('Pick your name from the team roster');
        const holder = registry.socketFor(code, memberId);
        if (holder && holder !== socket.id && io.sockets.sockets.get(holder)?.connected) {
          throw new RoomError('This name is already in the game on another device');
        }
        registry.bindMember(code, memberId, socket.id);
        socket.data = { code, memberId, isFacilitator: false };
        await socket.join(code);
        await rooms.apply(code, { type: 'join', memberId, name: member.name });
      });
    });

    on(socket, 'facilitator:join', async ({ code: rawCode, teamId, key }) => {
      const code = String(rawCode ?? '').toUpperCase();
      await registry.run(code, async () => {
        const room = await rooms.load(code);
        const ok = room.facilitatorSocketKey === String(teamId) && (await teamService.verifyFacilitator(String(teamId), String(key ?? '')));
        if (!ok) throw new RoomError('Facilitator key not valid for this room');
        socket.data = { code, isFacilitator: true };
        await socket.join(code);
        await rooms.broadcast(code);
      });
    });

    on(socket, 'vote', async ({ card }) => {
      const { code, memberId } = requireMember(socket);
      await registry.run(code, () => rooms.apply(code, { type: 'vote', memberId, card: String(card) }));
    });

    on(socket, 'clearVote', async () => {
      const { code, memberId } = requireMember(socket);
      await registry.run(code, () => rooms.apply(code, { type: 'clearVote', memberId }));
    });

    on(socket, 'hunter:risk', async ({ text }) => {
      const { code, memberId } = requireMember(socket);
      await registry.run(code, () => rooms.apply(code, { type: 'hunterRisk', memberId, text: String(text ?? '') }));
    });

    on(socket, 'hunter:guess', async ({ guessId }) => {
      const { code, memberId } = requireMember(socket);
      await registry.run(code, () => rooms.apply(code, { type: 'hunterGuess', memberId, guessId: String(guessId) }));
    });

    on(socket, 'fac:action', async (payload) => {
      const { code, isFacilitator } = socket.data;
      if (!code || !isFacilitator) throw new RoomError('Facilitator only');
      const event = toRoomEvent(payload as unknown as FacilitatorAction, clock);
      await registry.run(code, () => rooms.apply(code, event));
    });

    socket.on('disconnect', () => {
      const { code, memberId } = socket.data;
      if (!code || !memberId) return;
      void registry
        .run(code, async () => {
          if (registry.socketFor(code, memberId) !== socket.id) return; // replaced by a newer socket
          registry.unbindMember(code, memberId);
          if (registry.get(code)) await rooms.apply(code, { type: 'disconnect', memberId });
        })
        .catch((err) => console.error('disconnect', err));
    });
  });
}
