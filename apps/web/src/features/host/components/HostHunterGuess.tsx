import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { FacilitatorControls } from './FacilitatorControls';
import type { HostPhaseProps } from './types';

/** Never shows who the hunter is: only who has guessed. */
export function HostHunterGuess({ room, actions }: HostPhaseProps) {
  const guessed = new Set(room.guessedIds);
  return (
    <>
      <main className="flex flex-1 flex-col items-center justify-center gap-10 px-6 py-10 text-center 2xl:px-10">
        <div>
          <p className="font-display text-2xl uppercase tracking-widest text-gold">Main event</p>
          <h1 className="font-display text-7xl font-bold uppercase tracking-wide text-white 2xl:text-8xl">Who was the secret Risk Hunter?</h1>
          <p className="mt-4 flex items-center justify-center gap-3 text-2xl text-gray-300">
            <span aria-hidden className="animate-live size-3 rounded-full bg-gold" />
            Judges are guessing… <span className="font-mono font-bold text-gold">{room.guessedIds.length}</span> of {room.players.length} in
          </p>
        </div>
        <ul className="flex flex-wrap justify-center gap-4">
          {room.players.map((p) => (
            <li key={p.memberId} className={`flex items-center gap-3 rounded border px-4 py-3 ${guessed.has(p.memberId) ? 'border-gold/60 bg-gold/10' : 'border-white/10 bg-ink-850'}`}>
              <Avatar name={p.name} size="sm" tone={guessed.has(p.memberId) ? 'gold' : 'default'} />
              <span className="font-display text-xl font-semibold uppercase whitespace-nowrap text-white">{p.name}</span>
              <span className="font-mono text-sm font-bold uppercase text-gold">{guessed.has(p.memberId) ? '✓' : '…'}</span>
            </li>
          ))}
        </ul>
      </main>
      <FacilitatorControls status="Was the hunter's risk real?">
        <Button size="lg" variant="outline" onClick={() => actions.act({ type: 'endSession', riskWasReal: false })}>
          Reveal — not a real risk
        </Button>
        <Button size="lg" variant="mint" onClick={() => actions.act({ type: 'endSession', riskWasReal: true })}>
          Reveal — risk was real
        </Button>
      </FacilitatorControls>
    </>
  );
}
