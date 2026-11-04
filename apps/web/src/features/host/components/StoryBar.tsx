import type { ReactNode } from 'react';
import type { PublicRoomView } from '@sprint-raid/game';
import { RoomQueries } from '@/lib/game/room-queries';

/** Broadcast lower-third with the current story. */
export function StoryBar({ room, aside, showDescription = false }: { room: PublicRoomView; aside?: ReactNode; showDescription?: boolean }) {
  const story = new RoomQueries(room).story;
  if (!story) return null;
  return (
    <section aria-label="Current story" className="flex items-center gap-6 rounded border border-gold/60 border-x-4 border-x-gold bg-ink-900/90 px-6 py-4 2xl:py-6">
      {story.key && <span className="shrink-0 -skew-x-6 rounded bg-gold px-4 py-1.5 font-mono text-2xl font-bold text-ink-950 2xl:text-3xl">{story.key}</span>}
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-3xl font-bold uppercase tracking-wide text-white 2xl:text-5xl">{story.title}</h1>
        {showDescription && story.description && <p className="mt-1 line-clamp-2 text-base text-gray-300 2xl:text-xl">{story.description}</p>}
      </div>
      {aside && <div className="shrink-0 border-l border-white/10 pl-6 text-right">{aside}</div>}
    </section>
  );
}

export function StoryBarAside({ label, value }: { label: string; value: string }) {
  return (
    <>
      <p className="font-display text-sm uppercase tracking-widest whitespace-nowrap text-gray-400">{label}</p>
      <p className="font-display text-xl font-bold uppercase tracking-wide whitespace-nowrap text-gold 2xl:text-2xl">{value}</p>
    </>
  );
}
