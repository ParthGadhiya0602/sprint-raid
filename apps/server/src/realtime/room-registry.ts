import type { RoomState } from '@sprint-raid/game';

/** In-memory state for live rooms of one kind: one Node process owns every room. */
export class RoomRegistry<S = RoomState> {
  private readonly rooms = new Map<string, S>();
  private readonly memberSockets = new Map<string, Map<string, string>>(); // code -> memberId -> socket id
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly queues = new Map<string, Promise<unknown>>();

  get(code: string) { return this.rooms.get(code); }
  set(code: string, room: S) { this.rooms.set(code, room); }

  /** Serialise work per room so async DB calls never interleave state changes. */
  run<T>(code: string, fn: () => Promise<T>): Promise<T> {
    const next = (this.queues.get(code) ?? Promise.resolve()).then(fn, fn);
    this.queues.set(code, next.catch(() => {}));
    return next;
  }

  socketFor(code: string, memberId: string) { return this.memberSockets.get(code)?.get(memberId); }

  bindMember(code: string, memberId: string, socketId: string) {
    const sockets = this.memberSockets.get(code) ?? new Map<string, string>();
    sockets.set(memberId, socketId);
    this.memberSockets.set(code, sockets);
  }

  unbindMember(code: string, memberId: string) { this.memberSockets.get(code)?.delete(memberId); }

  setTimer(code: string, timer: NodeJS.Timeout | null) {
    clearTimeout(this.timers.get(code));
    if (timer) this.timers.set(code, timer);
    else this.timers.delete(code);
  }

  remove(code: string) {
    this.setTimer(code, null);
    this.rooms.delete(code);
    this.memberSockets.delete(code);
    this.queues.delete(code);
  }
}
