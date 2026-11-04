import { RoomQueries } from '@/lib/game/room-queries';
import type { PlayerPhaseProps } from './types';

export function AgreedView({ room }: PlayerPhaseProps) {
  const story = new RoomQueries(room).story;
  const unit = room.scaleId === 'tshirt' ? '' : ' points';
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-20 text-center">
      {story && <p className="font-display text-xl uppercase tracking-wide text-gray-300">{story.key ? `${story.key} · ` : ''}{story.title}</p>}
      <h1 className="font-display text-6xl font-bold uppercase tracking-wide text-white">
        {room.parked ? (
          <span className="text-gray-300">Parked</span>
        ) : (
          <>
            Agreed: <span className="text-gold">{room.agreedPoints}{unit}</span>
          </>
        )}
      </h1>
      <p className="flex items-center gap-3 text-lg text-gray-300">
        <span aria-hidden className="animate-live size-2.5 rounded-full bg-gold" />
        Waiting for the next story…
      </p>
    </main>
  );
}
