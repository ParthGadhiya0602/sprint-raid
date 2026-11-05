import { randomUUID } from 'node:crypto';
import type { Server } from 'socket.io';
import { RoomError, type RetroColumn, type RetroEvent, type RetroState } from '@sprint-raid/game';
import type { RosterService } from '../modules/roster/roster.service';
import type { TeamService } from '../modules/teams/team.service';
import type { RoomRegistry } from './room-registry';
import type { RetroRoomService } from './retro.service';
import type { RoomSocket } from './room.types';

type Payload = Record<string, unknown>;

/** Retro socket events. Joins arrive through RoomHandlers, which dispatches on the session kind. */
export class RetroHandlers {
  constructor(
    private readonly io: Server,
    private readonly retros: RetroRoomService,
    private readonly registry: RoomRegistry<RetroState>,
    private readonly roster: RosterService,
    private readonly teams: TeamService,
  ) {}

  /** Attaches the retro events to one socket; `on` reports errors back to the sender. */
  attach(socket: RoomSocket, on: (event: string, handler: (p: Payload) => Promise<void>) => void): void {
    on('retro:hindsightVote', (p) => this.asMember(socket, (memberId) => ({ type: 'hindsightVote', memberId, card: String(p.card) })));
    on('retro:shoutout', (p) =>
      this.asMember(socket, (memberId) => ({ type: 'shoutout', id: randomUUID(), fromId: memberId, toId: String(p.toId ?? ''), text: String(p.text ?? '') })));
    on('retro:card', (p) =>
      this.asMember(socket, (memberId) => ({
        type: 'addCard', id: randomUUID(), memberId, column: String(p.column) as RetroColumn, text: String(p.text ?? ''), anonymous: p.anonymous === true,
      })));
    on('retro:deleteCard', (p) => this.asMember(socket, (memberId) => ({ type: 'deleteCard', memberId, cardId: String(p.cardId ?? '') })));
    on('retro:dot', (p) => this.asMember(socket, (memberId) => ({ type: 'dotVote', memberId, cardId: String(p.cardId ?? '') })));
    on('retro:undot', (p) => this.asMember(socket, (memberId) => ({ type: 'dotUnvote', memberId, cardId: String(p.cardId ?? '') })));
    on('retro:fac', (p) => this.facilitatorAction(socket, p));
  }

  async join(socket: RoomSocket, code: string, memberId: string): Promise<void> {
    await this.registry.run(code, async () => {
      const room = await this.retros.load(code);
      const member = await this.roster.findMember(room.facilitatorSocketKey, memberId);
      if (!member) throw new RoomError('Pick your name from the team roster');
      const holder = this.registry.socketFor(code, memberId);
      if (holder && holder !== socket.id && this.io.sockets.sockets.get(holder)?.connected) {
        throw new RoomError('This name is already in the game on another device');
      }
      this.registry.bindMember(code, memberId, socket.id);
      socket.data = { kind: 'retro', code, memberId, isFacilitator: false };
      await socket.join(code);
      await this.retros.apply(code, { type: 'join', memberId, name: member.name });
    });
  }

  async facilitatorJoin(socket: RoomSocket, code: string, teamId: string, key: string): Promise<void> {
    await this.registry.run(code, async () => {
      const room = await this.retros.load(code);
      const valid = room.facilitatorSocketKey === teamId && (await this.teams.verifyFacilitator(teamId, key));
      if (!valid) throw new RoomError('Facilitator key not valid for this room');
      socket.data = { kind: 'retro', code, isFacilitator: true };
      await socket.join(code);
      await this.retros.broadcast(code);
    });
  }

  /** True while the retro is in memory, including its 10 minutes after ending. */
  isLoaded(code: string): boolean {
    return !!this.registry.get(code);
  }

  async disconnect(socket: RoomSocket): Promise<void> {
    const { code, memberId } = socket.data;
    if (!code || !memberId) return;
    await this.registry.run(code, async () => {
      if (this.registry.socketFor(code, memberId) !== socket.id) return; // replaced by a newer socket
      this.registry.unbindMember(code, memberId);
      if (this.registry.get(code)) await this.retros.apply(code, { type: 'disconnect', memberId });
    });
  }

  private async asMember(socket: RoomSocket, toEvent: (memberId: string) => RetroEvent): Promise<void> {
    const { kind, code, memberId } = socket.data;
    if (kind !== 'retro' || !code || !memberId) throw new RoomError('Join the retro first');
    await this.registry.run(code, () => this.retros.apply(code, toEvent(memberId)));
  }

  private async facilitatorAction(socket: RoomSocket, p: Payload): Promise<void> {
    const { kind, code, isFacilitator } = socket.data;
    if (kind !== 'retro' || !code || !isFacilitator) throw new RoomError('Facilitator only');
    await this.registry.run(code, async () => {
      // A double-clicked Next or Skip arrives twice; the second one names a phase/story that is already gone.
      const room = this.registry.get(code);
      if (p.type === 'next') {
        if (room && p.from === room.phase) await this.retros.next(code);
        return;
      }
      if (p.type === 'hindsightConfirm' && room?.stories[room.storyIdx]?.id !== p.storyId) return;
      await this.retros.apply(code, RetroHandlers.toEvent(p));
    });
  }

  private static toEvent(p: Payload): RetroEvent {
    const optional = (v: unknown) => (typeof v === 'string' && v ? v : null);
    switch (p.type) {
      case 'hindsightReveal': return { type: 'hindsightReveal' };
      case 'hindsightConfirm': return { type: 'hindsightConfirm', value: optional(p.value) };
      case 'prevActionDone': return { type: 'prevActionDone', actionId: String(p.actionId ?? ''), done: p.done === true };
      case 'addAction': return { type: 'addAction', id: randomUUID(), text: String(p.text ?? ''), ownerId: optional(p.ownerId), cardId: optional(p.cardId) };
      case 'removeAction': return { type: 'removeAction', actionId: String(p.actionId ?? '') };
      default: throw new RoomError('Unknown action');
    }
  }
}
