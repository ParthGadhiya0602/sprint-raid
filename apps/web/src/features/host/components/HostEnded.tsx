import { Avatar } from '@/components/ui/Avatar';
import { ButtonLink } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Pill } from '@/components/ui/Pill';
import { RoomQueries } from '@/lib/game/room-queries';
import { cx } from '@/lib/cx';
import type { HostPhaseProps } from './types';

export function HostEnded({ room }: HostPhaseProps) {
  const reveal = room.hunterReveal;
  if (!reveal) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <h1 className="font-display text-8xl font-bold uppercase tracking-wide text-white">Session complete</h1>
        <p className="text-2xl text-gray-300">Thanks, judges. See you next sprint.</p>
        <ButtonLink href="/" variant="outline">
          Back to setup
        </ButtonLink>
      </main>
    );
  }

  const q = new RoomQueries(room);
  const hunterId = reveal.hunterId;
  // The hunter's own guess is decoy only; scoring ignores it, so the poll does too.
  const guesses = Object.entries(reveal.guesses).filter(([guesser]) => guesser !== hunterId);
  const tally = room.players
    .map((p) => ({ id: p.memberId, name: p.name, votes: guesses.filter(([, suspect]) => suspect === p.memberId).length }))
    .sort((a, b) => b.votes - a.votes);
  const spotted = guesses.filter(([, suspect]) => suspect === hunterId).length;
  const judges = room.players.filter((p) => p.memberId !== hunterId).length;
  const scorers = Object.entries(reveal.points);

  return (
    <main className="flex flex-1 flex-col gap-5 px-6 py-5 2xl:gap-8 2xl:px-10 2xl:py-8">
      <section className="flex items-center gap-5 rounded border border-white/10 border-l-4 border-l-gold bg-ink-900/90 px-6 py-3">
        <span className="-skew-x-6 rounded bg-gold px-3 py-1 font-display text-base font-bold uppercase tracking-wider whitespace-nowrap text-ink-950">Main event</span>
        <h1 className="font-display text-4xl font-bold uppercase tracking-wide text-white 2xl:text-5xl">The secret Risk Hunter was…</h1>
      </section>

      <div className="grid flex-1 gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] 2xl:gap-8">
        <section className="flex flex-col items-center justify-center gap-3 rounded border-2 border-gold bg-ink-900/90 p-5 2xl:gap-5 shadow-[0_0_40px_rgb(245_183_0/0.15)]">
          <Avatar name={q.name(hunterId)} tone="gold" size="lg" className="2xl:size-40 2xl:text-6xl" />
          <p className="font-display text-6xl leading-none font-bold uppercase text-white 2xl:text-8xl">{q.name(hunterId)}</p>
          <span className="-skew-x-6 rounded bg-gold px-4 py-1 font-display text-lg font-bold uppercase italic text-ink-950">Risk Hunter</span>
          <div className="mt-2 w-full max-w-xl rounded border border-white/10 bg-ink-950/70 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className="font-display text-base font-semibold uppercase tracking-widest text-gold">The risk they raised</p>
              <Pill tone={reveal.riskWasReal ? 'mint' : 'muted'}>{reveal.riskWasReal ? '✓ Confirmed real by facilitator' : 'Not a real risk'}</Pill>
            </div>
            <p className="border-l-2 border-gold pl-4 text-xl text-gray-100 italic">{reveal.riskRaised ? `“${reveal.riskRaised}”` : 'No risk was logged.'}</p>
          </div>
        </section>

        <Panel title="Judges’ guesses" aside={<span className="font-mono text-sm uppercase text-gray-400">Suspect poll ({guesses.length} votes)</span>} className="flex flex-col">
          <ul className="flex flex-col gap-1.5">
            {tally.map((t) => {
              const correct = t.id === hunterId;
              const pct = guesses.length ? Math.round((t.votes / guesses.length) * 100) : 0;
              return (
                <li key={t.id} className={cx('rounded px-2 py-0.5', correct && 'border border-gold/60 bg-gold/10')}>
                  <div className="flex items-center justify-between gap-3 font-display text-lg uppercase">
                    <span className={cx('flex items-center gap-2 font-semibold', correct ? 'text-gold' : 'text-white')}>
                      {t.name} {correct && <Pill tone="solidGold">Correct</Pill>}
                    </span>
                    <span className="font-mono text-sm text-gray-300">
                      {t.votes} {t.votes === 1 ? 'vote' : 'votes'} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 rounded-sm bg-white/10">
                    <div className={cx('h-full rounded-sm', correct ? 'bg-gold' : 'bg-gray-500')} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 mb-2 font-display text-sm uppercase tracking-widest text-gray-400">Who guessed who</p>
          <ul className="flex flex-col gap-1.5">
            {guesses.map(([guesser, suspect]) => (
              <li key={guesser} className={cx('flex items-center justify-between gap-3 rounded border px-3 py-1 font-display text-base uppercase', suspect === hunterId ? 'border-gold/60 bg-gold/10 text-gold' : 'border-white/10 text-white')}>
                <span className="font-semibold">{q.name(guesser)}</span>
                <span className="text-sm text-gray-400">
                  guessed <span className={cx('text-base font-semibold', suspect === hunterId ? 'text-gold' : 'text-white')}>{q.name(suspect)}</span>
                </span>
              </li>
            ))}
            {guesses.length === 0 && <li className="text-base text-gray-400">Nobody guessed.</li>}
          </ul>
          <p className="mt-auto flex items-center gap-2 border-t border-white/10 pt-3 text-lg text-gray-100">
            <span aria-hidden className="size-2 rounded-full bg-gold" />
            Only {spotted} of {judges} judges spotted them.
          </p>
        </Panel>
      </div>

      <section aria-label="Points" className="flex flex-wrap gap-4 rounded border border-white/10 bg-ink-900/80 px-6 py-3">
        <p className="font-display text-base font-semibold uppercase tracking-widest text-gray-400">Points</p>
        {scorers.length === 0 && <p className="text-base text-gray-300">No points this time.</p>}
        {scorers.map(([id, pts]) => (
          <span key={id} className="font-display text-lg uppercase whitespace-nowrap text-white">
            {q.name(id)} <span className="font-mono font-bold text-gold">+{pts}</span>
            <span className="ml-2 text-sm text-gray-400">{id === hunterId ? 'Hunter bonus' : 'Sharp eye'}</span>
          </span>
        ))}
      </section>
    </main>
  );
}
