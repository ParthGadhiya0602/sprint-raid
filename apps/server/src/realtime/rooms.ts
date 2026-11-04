import type { Server, Socket } from 'socket.io';
import {
  createRoom, publicView, roomReducer, RoomError, scoreRiskHunter,
  type Card, type RoomEvent, type RoomState, type Rng,
} from '@sprint-raid/game';
import * as repoModule from '../db/repo';

type Repo = typeof repoModule;
interface SocketData { code?: string; memberId?: string; isFacilitator?: boolean }
type RoomSocket = Socket & { data: SocketData };

type FacAction =
  | { type: 'startStory'; storyIdx: number }
  | { type: 'reveal' }
  | { type: 'startShowdown' }
  | { type: 'nextSpeaker' }
  | { type: 'endShowdown' }
  | { type: 'agree'; points: Card }
  | { type: 'park' }
  | { type: 'openHunterGuess' }
  | { type: 'endSession'; riskWasReal: boolean };

const ROOM_TTL_AFTER_END_MS = 10 * 60 * 1000;

export function attachRooms(io: Server, deps: { repo: Repo; rng: Rng; now: () => number }) {
  const { repo, rng, now } = deps;
  const rooms = new Map<string, RoomState>();
  const memberSockets = new Map<string, Map<string, string>>(); // code -> memberId -> socket id
  const timers = new Map<string, NodeJS.Timeout>();
  const queues = new Map<string, Promise<unknown>>();

  /** Serialise work per room so async DB calls never interleave state changes. */
  function inRoom<T>(code: string, fn: () => Promise<T>): Promise<T> {
    const next = (queues.get(code) ?? Promise.resolve()).then(fn, fn);
    queues.set(code, next.catch(() => {}));
    return next;
  }

  async function loadRoom(code: string) {
    const existing = rooms.get(code);
    if (existing) return existing;
    const session = await repo.getSessionByCode(code);
    if (!session || session.endedAt) throw new RoomError('Room not found or already ended');
    const stories = await repo.listStories(session.teamId, { unestimatedOnly: true });
    const room = createRoom({
      code, sessionId: session.sessionId, scaleId: session.scaleId, threshold: session.threshold,
      facilitatorSocketKey: session.teamId, stories,
    });
    rooms.set(code, room);
    return room;
  }

  async function broadcast(code: string) {
    const room = rooms.get(code);
    if (!room) return;
    for (const s of await io.in(code).fetchSockets()) {
      const data = s.data as SocketData;
      s.emit('room', publicView(room, { memberId: data.memberId ?? null, isFacilitator: !!data.isFacilitator }));
    }
  }

  function syncTimer(code: string) {
    clearTimeout(timers.get(code));
    timers.delete(code);
    const room = rooms.get(code);
    if (room?.phase !== 'showdown' || !room.showdown) return;
    const { speaker, endsAt } = room.showdown;
    timers.set(code, setTimeout(() => {
      void inRoom(code, async () => {
        const cur = rooms.get(code);
        // Ignore a stale timer if the speaker already changed.
        if (cur?.phase !== 'showdown' || cur.showdown?.speaker !== speaker) return;
        await apply(code, { type: 'nextSpeaker', now: now() });
      }).catch((err) => console.error('showdown timer', err));
    }, Math.max(0, endsAt - now())));
  }

  /** Reduce, persist side effects, re-arm timers, broadcast. */
  async function apply(code: string, event: RoomEvent) {
    const before = rooms.get(code);
    if (!before) throw new RoomError('Room not loaded');
    const after = roomReducer(before, event);
    rooms.set(code, after);
    if ((event.type === 'agree' || event.type === 'park') && after.storyIdx >= 0) {
      await repo.saveStoryResult({
        sessionId: after.sessionId, storyId: after.stories[after.storyIdx].id,
        firstVotes: after.firstVotes, finalVotes: after.votes,
        agreedPoints: after.agreedPoints, parked: after.parked, showdowns: after.showdownsUsed,
      });
    }
    if (event.type === 'endSession') {
      if (after.hunterId) {
        await repo.saveHunterResult({
          sessionId: after.sessionId, hunterMemberId: after.hunterId, riskRaised: after.riskRaised,
          riskWasReal: event.riskWasReal, guesses: after.hunterGuesses,
          points: scoreRiskHunter({ hunterId: after.hunterId, guesses: after.hunterGuesses, riskWasReal: event.riskWasReal }),
        });
      } else {
        await repo.endSession(after.sessionId);
      }
      setTimeout(() => { rooms.delete(code); memberSockets.delete(code); queues.delete(code); }, ROOM_TTL_AFTER_END_MS).unref();
    }
    syncTimer(code);
    await broadcast(code);
  }

  function handle(socket: RoomSocket, name: string, fn: (payload: Record<string, unknown>) => Promise<void>) {
    socket.on(name, (payload: unknown) => {
      fn((payload ?? {}) as Record<string, unknown>).catch((err) => {
        if (err instanceof RoomError) socket.emit('err', { message: err.message });
        else {
          console.error(name, err);
          socket.emit('err', { message: 'Something went wrong' });
        }
      });
    });
  }

  function requireMember(socket: RoomSocket) {
    const { code, memberId } = socket.data;
    if (!code || !memberId) throw new RoomError('Join the room first');
    return { code, memberId };
  }

  io.on('connection', (raw) => {
    const socket = raw as unknown as RoomSocket;

    handle(socket, 'join', async ({ code: rawCode, memberId }) => {
      const code = String(rawCode ?? '').toUpperCase();
      const id = String(memberId ?? '');
      await inRoom(code, async () => {
        await loadRoom(code);
        const session = (await repo.getSessionByCode(code))!;
        const member = (await repo.listRoster(session.teamId)).find((m) => m.id === id);
        if (!member) throw new RoomError('Pick your name from the team roster');
        const sockets = memberSockets.get(code) ?? new Map<string, string>();
        const holder = sockets.get(id);
        if (holder && holder !== socket.id && io.sockets.sockets.get(holder)?.connected) {
          throw new RoomError('This name is already in the game on another device');
        }
        sockets.set(id, socket.id);
        memberSockets.set(code, sockets);
        socket.data = { code, memberId: id, isFacilitator: false };
        await socket.join(code);
        await apply(code, { type: 'join', memberId: id, name: member.name });
      });
    });

    handle(socket, 'facilitator:join', async ({ code: rawCode, teamId, key }) => {
      const code = String(rawCode ?? '').toUpperCase();
      await inRoom(code, async () => {
        const room = await loadRoom(code);
        const ok = room.facilitatorSocketKey === String(teamId) && (await repo.verifyFacilitator(String(teamId), String(key ?? '')));
        if (!ok) throw new RoomError('Facilitator key not valid for this room');
        socket.data = { code, isFacilitator: true };
        await socket.join(code);
        await broadcast(code);
      });
    });

    handle(socket, 'vote', async ({ card }) => {
      const { code, memberId } = requireMember(socket);
      await inRoom(code, () => apply(code, { type: 'vote', memberId, card: String(card) }));
    });

    handle(socket, 'clearVote', async () => {
      const { code, memberId } = requireMember(socket);
      await inRoom(code, () => apply(code, { type: 'clearVote', memberId }));
    });

    handle(socket, 'hunter:risk', async ({ text }) => {
      const { code, memberId } = requireMember(socket);
      await inRoom(code, () => apply(code, { type: 'hunterRisk', memberId, text: String(text ?? '') }));
    });

    handle(socket, 'hunter:guess', async ({ guessId }) => {
      const { code, memberId } = requireMember(socket);
      await inRoom(code, () => apply(code, { type: 'hunterGuess', memberId, guessId: String(guessId) }));
    });

    handle(socket, 'fac:action', async (payload) => {
      const { code, isFacilitator } = socket.data;
      if (!code || !isFacilitator) throw new RoomError('Facilitator only');
      const a = payload as unknown as FacAction;
      const event: RoomEvent | null =
        a.type === 'startStory' ? { type: 'startStory', storyIdx: Number(a.storyIdx), rng }
        : a.type === 'startShowdown' ? { type: 'startShowdown', now: now(), rng }
        : a.type === 'nextSpeaker' ? { type: 'nextSpeaker', now: now() }
        : a.type === 'agree' ? { type: 'agree', points: String(a.points) }
        : a.type === 'endSession' ? { type: 'endSession', riskWasReal: !!a.riskWasReal }
        : ['reveal', 'endShowdown', 'park', 'openHunterGuess'].includes(a.type) ? ({ type: a.type } as RoomEvent)
        : null;
      if (!event) throw new RoomError('Unknown action');
      await inRoom(code, () => apply(code, event));
    });

    socket.on('disconnect', () => {
      const { code, memberId } = socket.data;
      if (!code || !memberId) return;
      void inRoom(code, async () => {
        if (memberSockets.get(code)?.get(memberId) !== socket.id) return; // replaced by a newer socket
        memberSockets.get(code)!.delete(memberId);
        if (rooms.has(code)) await apply(code, { type: 'disconnect', memberId });
      }).catch((err) => console.error('disconnect', err));
    });
  });
}
