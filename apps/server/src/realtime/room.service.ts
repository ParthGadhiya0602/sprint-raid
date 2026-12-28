import type { Server } from 'socket.io';
import { createRoom, publicView, roomReducer, RoomError, scoreRiskHunter, type RoomEvent, type RoomState } from '@sprint-raid/game';
import type { SessionService } from '../modules/sessions/session.service';
import type { StoryService } from '../modules/stories/story.service';
import type { RoomRegistry } from './room-registry';
import type { Clock, SocketData } from './room.types';

/** Owns the room lifecycle: load, apply events, persist results, timers, broadcast. */
export class RoomService {
  private static readonly TTL_AFTER_END_MS = 10 * 60 * 1000;

  constructor(
    private readonly io: Server,
    private readonly registry: RoomRegistry,
    private readonly clock: Clock,
    private readonly sessions: SessionService,
    private readonly stories: StoryService,
  ) {}

  async load(code: string): Promise<RoomState> {
    const existing = this.registry.get(code);
    if (existing) return existing;
    const session = await this.sessions.findByCode(code);
    if (!session || session.endedAt || session.kind !== 'grooming') throw new RoomError('Room not found or already ended');
    const room = createRoom({
      code,
      sessionId: session.sessionId,
      scaleId: session.scaleId,
      threshold: session.threshold,
      facilitatorSocketKey: session.teamId,
      stories: await this.stories.listForGrooming(session.teamId, session.sessionId, session.storyIds),
    });
    this.registry.set(code, room);
    return room;
  }

  /**
   * Reduce, persist, re-arm the showdown timer, broadcast.
   * If persisting fails the in-memory state is rolled back, so memory and DB never disagree.
   */
  async apply(code: string, event: RoomEvent): Promise<void> {
    const before = this.registry.get(code);
    if (!before) throw new RoomError('Room not loaded');
    const after = roomReducer(before, event); // RoomError for illegal moves propagates to the handler
    this.registry.set(code, after);
    try {
      await this.persist(code, event, after);
    } catch (err) {
      this.registry.set(code, before);
      throw err;
    }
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

  private async persist(code: string, event: RoomEvent, room: RoomState): Promise<void> {
    if ((event.type === 'agree' || event.type === 'park') && room.storyIdx >= 0) {
      await this.sessions.saveStoryResult({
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
      await this.sessions.finish(room.sessionId, hunter);
      setTimeout(() => this.registry.remove(code), RoomService.TTL_AFTER_END_MS).unref();
    }
  }

  private syncTimer(code: string): void {
    const room = this.registry.get(code);
    if (room?.phase !== 'showdown' || !room.showdown) {
      this.registry.setTimer(code, null);
      return;
    }
    const { speaker, endsAt } = room.showdown;
    const timer = setTimeout(() => void this.advanceSpeaker(code, speaker), Math.max(0, endsAt - this.clock.now()));
    this.registry.setTimer(code, timer);
  }

  private async advanceSpeaker(code: string, expectedSpeaker: 'high' | 'low'): Promise<void> {
    try {
      await this.registry.run(code, async () => {
        const current = this.registry.get(code);
        // Ignore a stale timer if the speaker already changed.
        if (current?.phase !== 'showdown' || current.showdown?.speaker !== expectedSpeaker) return;
        await this.apply(code, { type: 'nextSpeaker', now: this.clock.now() });
      });
    } catch (err) {
      // Timer callbacks have no caller to report to; log with context.
      console.error(`[room ${code}] showdown timer failed`, err);
    }
  }
}
