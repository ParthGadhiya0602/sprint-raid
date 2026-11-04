import type { Server } from 'socket.io';
import { createRoom, publicView, roomReducer, RoomError, scoreRiskHunter, type RoomEvent, type RoomState } from '@sprint-raid/game';
import * as sessionService from '../modules/sessions/session.service';
import * as storyService from '../modules/stories/story.service';
import type { RoomRegistry } from './room-registry';
import type { Clock, SocketData } from './room.types';

const ROOM_TTL_AFTER_END_MS = 10 * 60 * 1000;

/** Owns the room lifecycle: load, apply events, persist results, timers, broadcast. */
export class RoomService {
  constructor(
    private readonly io: Server,
    private readonly registry: RoomRegistry,
    private readonly clock: Clock,
  ) {}

  async load(code: string): Promise<RoomState> {
    const existing = this.registry.get(code);
    if (existing) return existing;
    const session = await sessionService.findByCode(code);
    if (!session || session.endedAt) throw new RoomError('Room not found or already ended');
    const room = createRoom({
      code,
      sessionId: session.sessionId,
      scaleId: session.scaleId,
      threshold: session.threshold,
      facilitatorSocketKey: session.teamId,
      stories: await storyService.listUnestimated(session.teamId),
    });
    this.registry.set(code, room);
    return room;
  }

  /** Reduce, persist side effects, re-arm the showdown timer, broadcast. */
  async apply(code: string, event: RoomEvent): Promise<void> {
    const before = this.registry.get(code);
    if (!before) throw new RoomError('Room not loaded');
    const after = roomReducer(before, event);
    this.registry.set(code, after);
    await this.persist(code, event, after);
    this.syncTimer(code);
    await this.broadcast(code);
  }

  async broadcast(code: string): Promise<void> {
    const room = this.registry.get(code);
    if (!room) return;
    for (const socket of await this.io.in(code).fetchSockets()) {
      const data = socket.data as SocketData;
      socket.emit('room', publicView(room, { memberId: data.memberId ?? null, isFacilitator: !!data.isFacilitator }));
    }
  }

  private async persist(code: string, event: RoomEvent, room: RoomState) {
    if ((event.type === 'agree' || event.type === 'park') && room.storyIdx >= 0) {
      await sessionService.saveStoryResult({
        sessionId: room.sessionId,
        storyId: room.stories[room.storyIdx].id,
        firstVotes: room.firstVotes,
        finalVotes: room.votes,
        agreedPoints: room.agreedPoints,
        parked: room.parked,
        showdowns: room.showdownsUsed,
      });
    }
    if (event.type === 'endSession') {
      const hunter = room.hunterId
        ? {
            hunterMemberId: room.hunterId,
            riskRaised: room.riskRaised,
            riskWasReal: event.riskWasReal,
            guesses: room.hunterGuesses,
            points: scoreRiskHunter({ hunterId: room.hunterId, guesses: room.hunterGuesses, riskWasReal: event.riskWasReal }),
          }
        : null;
      await sessionService.finishSession(room.sessionId, hunter);
      setTimeout(() => this.registry.remove(code), ROOM_TTL_AFTER_END_MS).unref();
    }
  }

  private syncTimer(code: string) {
    const room = this.registry.get(code);
    if (room?.phase !== 'showdown' || !room.showdown) return this.registry.setTimer(code, null);
    const { speaker, endsAt } = room.showdown;
    const timer = setTimeout(() => {
      void this.registry
        .run(code, async () => {
          const current = this.registry.get(code);
          // Ignore a stale timer if the speaker already changed.
          if (current?.phase !== 'showdown' || current.showdown?.speaker !== speaker) return;
          await this.apply(code, { type: 'nextSpeaker', now: this.clock.now() });
        })
        .catch((err) => console.error('showdown timer', err));
    }, Math.max(0, endsAt - this.clock.now()));
    this.registry.setTimer(code, timer);
  }
}
