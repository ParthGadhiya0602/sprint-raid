import type { Player, PublicRoomView, StoryRef } from '@sprint-raid/game';

/** Read-only lookups over the public room view, shared by host and player screens. */
export class RoomQueries {
  constructor(private readonly room: PublicRoomView) {}

  get story(): StoryRef | null {
    return this.room.stories[this.room.storyIdx] ?? null;
  }

  /** "Bout 3 of 8"; before the first story just the card size. */
  get bout(): string {
    const total = this.room.stories.length;
    if (this.room.storyIdx < 0) return `${total} ${total === 1 ? 'bout' : 'bouts'}`;
    return `Bout ${this.room.storyIdx + 1} of ${total}`;
  }

  get hasNextStory(): boolean {
    return this.room.storyIdx + 1 < this.room.stories.length;
  }

  get connectedPlayers(): Player[] {
    return this.room.players.filter((p) => p.connected);
  }

  player(memberId: string): Player | null {
    return this.room.players.find((p) => p.memberId === memberId) ?? null;
  }

  name(memberId: string): string {
    return this.player(memberId)?.name ?? 'Unknown';
  }
}
