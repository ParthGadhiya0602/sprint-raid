import type { Card, PublicRetroView, PublicRoomView } from '@sprint-raid/game';
import { io, type Socket } from 'socket.io-client';

/** Facilitator controls sent over `fac:action` (mirrors the server's FacilitatorAction). */
export type FacilitatorAction =
  | { type: 'startStory'; storyIdx: number }
  | { type: 'reveal' }
  | { type: 'startShowdown' }
  | { type: 'nextSpeaker' }
  | { type: 'endShowdown' }
  | { type: 'agree'; points: Card }
  | { type: 'park' }
  | { type: 'openHunterGuess' }
  | { type: 'endSession'; riskWasReal: boolean };

export type RetroClientEvent = 'hindsightVote' | 'shoutout' | 'card' | 'deleteCard' | 'dot' | 'undot' | 'fac';

export type RoomJoin =
  | { role: 'player'; code: string; memberId: string }
  | { role: 'facilitator'; code: string; teamId: string; key: string };

type Unsubscribe = () => void;

/**
 * One Socket.IO connection to a room. The join is re-sent on every (re)connect,
 * because the server forgets a socket's identity when it drops.
 */
export class RoomConnection {
  private readonly socket: Socket;
  private join: RoomJoin | null = null;

  constructor(url: string) {
    this.socket = io(url, { autoConnect: false, transports: ['websocket', 'polling'] });
    this.socket.on('connect', () => this.sendJoin());
  }

  connect(join: RoomJoin): void {
    this.join = join;
    this.socket.connect();
  }

  joinAsPlayer(code: string, memberId: string): void {
    this.connect({ role: 'player', code, memberId });
  }

  joinAsFacilitator(code: string, teamId: string, key: string): void {
    this.connect({ role: 'facilitator', code, teamId, key });
  }

  disconnect(): void {
    this.join = null;
    this.socket.removeAllListeners();
    this.socket.disconnect();
  }

  vote(card: Card): void {
    this.emit('vote', { card });
  }

  clearVote(): void {
    this.emit('clearVote');
  }

  raiseRisk(text: string): void {
    this.emit('hunter:risk', { text });
  }

  guess(guessId: string): void {
    this.emit('hunter:guess', { guessId });
  }

  facilitatorAction(action: FacilitatorAction): void {
    this.emit('fac:action', action);
  }

  /** Retro events (`retro:*`); same connection, join and error handling as grooming. */
  retro(event: RetroClientEvent, payload: Record<string, unknown> = {}): void {
    this.emit(`retro:${event}`, payload);
  }

  onRetro(listener: (retro: PublicRetroView) => void): Unsubscribe {
    this.socket.on('retro', listener);
    return () => this.socket.off('retro', listener);
  }

  onRoom(listener: (room: PublicRoomView) => void): Unsubscribe {
    this.socket.on('room', listener);
    return () => this.socket.off('room', listener);
  }

  /** Server-side rejections (`err`) and connection failures. */
  onError(listener: (message: string) => void): Unsubscribe {
    const onErr = (p: { message?: string } | undefined) => listener(p?.message ?? 'Something went wrong');
    const onConnectError = () => listener("Can't reach the game server - retrying...");
    this.socket.on('err', onErr);
    this.socket.on('connect_error', onConnectError);
    return () => {
      this.socket.off('err', onErr);
      this.socket.off('connect_error', onConnectError);
    };
  }

  onConnectionChange(listener: (connected: boolean) => void): Unsubscribe {
    const up = () => listener(true);
    const down = () => listener(false);
    this.socket.on('connect', up);
    this.socket.on('disconnect', down);
    return () => {
      this.socket.off('connect', up);
      this.socket.off('disconnect', down);
    };
  }

  private sendJoin(): void {
    const j = this.join;
    if (!j) return;
    if (j.role === 'player') this.socket.emit('join', { code: j.code, memberId: j.memberId });
    else this.socket.emit('facilitator:join', { code: j.code, teamId: j.teamId, key: j.key });
  }

  /** Throws instead of silently buffering, so the UI can say the action did not go through. */
  private emit(event: string, payload?: unknown): void {
    if (!this.socket.connected) throw new Error('Not connected to the room - reconnecting, try again in a moment');
    this.socket.emit(event, payload);
  }
}
