import { Avatar } from '@/components/ui/Avatar';
import { RoomQueries } from '@/lib/game/room-queries';
import { cx } from '@/lib/cx';
import type { PlayerPhaseProps } from './types';

export function HunterGuessView({ room, me, actions }: PlayerPhaseProps) {
  const q = new RoomQueries(room);
  const suspects = room.players.filter((p) => p.memberId !== me);
  return (
    <>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6">
        <div>
          <h1 className="font-display text-5xl font-bold uppercase tracking-wide text-white sm:text-6xl">Who was the secret Risk Hunter?</h1>
          <p className="mt-2 text-lg text-gray-300">Think back - who pushed hardest on risks today?</p>
        </div>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5" aria-label="Suspects">
          {suspects.map((p) => {
            const picked = room.myGuess === p.memberId;
            return (
              <li key={p.memberId}>
                <button
                  type="button"
                  aria-pressed={picked}
                  aria-label={`Guess ${p.name}`}
                  onClick={() => actions.guess(p.memberId)}
                  className={cx(
                    'relative flex h-56 w-full cursor-pointer flex-col items-center justify-center gap-4 rounded border bg-ink-850/90 transition-colors',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
                    picked ? 'border-2 border-gold shadow-[0_0_28px_rgb(245_183_0/0.25)]' : 'border-white/10 hover:border-white/30',
                  )}
                >
                  {picked && <span aria-hidden className="absolute top-3 right-4 text-xl text-gold">✓</span>}
                  <Avatar name={p.name} size="lg" tone={picked ? 'gold' : 'default'} className="rounded" />
                  <span className="max-w-full truncate px-2 font-display text-2xl font-bold uppercase text-white">{p.name}</span>
                  {picked && <span className="rounded-sm bg-gold px-2 py-0.5 font-display text-base font-bold uppercase text-ink-950">Your guess</span>}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-base text-gray-400">You can change your guess until the facilitator reveals.</p>
          <p className="rounded border border-white/10 bg-ink-850 px-4 py-2 font-mono text-base font-bold uppercase tracking-wider text-gray-200">
            {room.guessedIds.length} of {room.players.length} judges have guessed
          </p>
        </div>
      </main>
      <footer className="border-t border-white/10 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <p className="text-base text-gray-400">Your guess stays hidden until the reveal.</p>
          <p className="font-mono text-base font-bold uppercase whitespace-nowrap text-gold">Your guess: {room.myGuess ? q.name(room.myGuess) : '-'}</p>
        </div>
      </footer>
    </>
  );
}
