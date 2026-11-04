import { RoomQueries } from '@/lib/game/room-queries';
import { RevealedScorecards } from './RevealedScorecards';
import { StoryPanel } from './StoryPanel';
import type { PlayerPhaseProps } from './types';

export function RevealedView({ room, me }: PlayerPhaseProps) {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
      <StoryPanel story={new RoomQueries(room).story} scaleId={room.scaleId} />
      <RevealedScorecards room={room} me={me} />
      <p className="flex items-center gap-3 text-lg text-gray-300">
        <span aria-hidden className="animate-live size-2.5 rounded-full bg-gold" />
        Cards are on the table. Waiting for the facilitator…
      </p>
    </main>
  );
}
