import type { Server } from 'socket.io';
import { dotCounts, retroPublicView, retroReducer, RoomError, type RetroEvent, type RetroState } from '@sprint-raid/game';
import type { RetroService } from '../modules/retro/retro.service';
import type { SessionService } from '../modules/sessions/session.service';
import type { RoomRegistry } from './room-registry';
import type { SocketData } from './room.types';

/** Live retro rooms: load, apply events, persist, broadcast. Mirrors RoomService for grooming. */
export class RetroRoomService {
  private static readonly TTL_AFTER_END_MS = 10 * 60 * 1000;

  constructor(
    private readonly io: Server,
    private readonly registry: RoomRegistry<RetroState>,
    private readonly sessions: SessionService,
    private readonly retros: RetroService,
  ) {}

  async load(code: string): Promise<RetroState> {
    const existing = this.registry.get(code);
    if (existing) return existing;
    const session = await this.sessions.findByCode(code);
    if (!session || session.endedAt || session.kind !== 'retro') throw new RoomError('Retro not found or already ended');
    const room = await this.retros.initialState(session);
    this.registry.set(code, room);
    return room;
  }

  /**
   * The facilitator's "next". Leaving hindsight needs the Oracle standings, which come from the DB,
   * so they are computed here and passed into the pure reducer.
   */
  async next(code: string): Promise<void> {
    const room = this.registry.get(code);
    if (!room) throw new RoomError('Retro not loaded');
    if (room.phase !== 'hindsight') return this.apply(code, { type: 'next' });
    if (!room.stories.every((st) => st.id in room.hindsight)) throw new RoomError('Confirm or skip every story first');
    const standings = await this.retros.standings(room);
    await this.apply(code, { type: 'next', leaderboard: standings.leaderboard, toldYouSo: standings.toldYouSo }, standings.oracle);
  }

  /** Reduce, persist (rolling memory back if the DB write fails), broadcast. */
  async apply(code: string, event: RetroEvent, oracleRows?: { memberId: string; points: number; exactHits: number }[]): Promise<void> {
    const before = this.registry.get(code);
    if (!before) throw new RoomError('Retro not loaded');
    const after = retroReducer(before, event);
    this.registry.set(code, after);
    try {
      await this.persist(code, event, before, after, oracleRows);
    } catch (err) {
      this.registry.set(code, before);
      throw err;
    }
    await this.broadcast(code);
  }

  async broadcast(code: string): Promise<void> {
    const room = this.registry.get(code);
    if (!room) return;
    for (const socket of await this.io.in(code).fetchSockets()) {
      const data = socket.data as SocketData;
      socket.emit('retro', retroPublicView(room, { memberId: data.memberId ?? null, isFacilitator: !!data.isFacilitator }));
    }
  }

  private async persist(
    code: string,
    event: RetroEvent,
    before: RetroState,
    after: RetroState,
    oracleRows?: { memberId: string; points: number; exactHits: number }[],
  ): Promise<void> {
    const db = this.retros.records;
    const sessionId = after.sessionId;
    switch (event.type) {
      case 'hindsightConfirm':
        await db.saveHindsight(sessionId, before.stories[before.storyIdx].id, event.value, before.hindsightVotes);
        break;
      case 'next':
        if (before.phase === 'hindsight') await db.saveOracle(sessionId, oracleRows ?? []);
        if (before.phase === 'dotVote') await db.saveDots(sessionId, dotCounts(after));
        if (after.phase === 'ended') {
          await db.endSession(sessionId);
          setTimeout(() => this.registry.remove(code), RetroRoomService.TTL_AFTER_END_MS).unref();
        }
        break;
      case 'prevActionDone':
        await db.reviewPrevAction(after.facilitatorSocketKey, event.actionId, event.done, sessionId);
        break;
      case 'shoutout':
        await db.insertShoutout(sessionId, after.shoutouts[after.shoutouts.length - 1]);
        break;
      case 'addCard':
        await db.insertCard(sessionId, after.cards[after.cards.length - 1]);
        break;
      case 'deleteCard':
        await db.deleteCard(sessionId, event.cardId);
        break;
      case 'addAction':
        await db.insertAction(after.facilitatorSocketKey, sessionId, after.actions[after.actions.length - 1]);
        break;
      case 'removeAction':
        await db.deleteAction(sessionId, event.actionId);
        break;
      default:
        break; // join, disconnect, votes, reveal and dots live in memory until their phase closes
    }
  }
}
