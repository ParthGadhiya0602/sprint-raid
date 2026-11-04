import { Avatar } from '@/components/ui/Avatar';
import { Panel } from '@/components/ui/Panel';
import { Pill } from '@/components/ui/Pill';
import { RoomQueries } from '@/lib/game/room-queries';
import type { PlayerPhaseProps } from './types';

export function EndedView({ room, me }: PlayerPhaseProps) {
  const reveal = room.hunterReveal;
  if (!reveal) {
    return (
      <main className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-24 text-center">
        <h1 className="font-display text-6xl font-bold uppercase tracking-wide text-white">Session over</h1>
        <p className="text-lg text-gray-400">Thanks for judging. See you next sprint.</p>
      </main>
    );
  }
  const q = new RoomQueries(room);
  const hunter = q.name(reveal.hunterId);
  const myPoints = reveal.points[me] ?? 0;
  const myGuess = reveal.guesses[me];
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-12 text-center">
      <p className="font-display text-2xl font-bold uppercase tracking-wide text-gray-300">The secret Risk Hunter was…</p>
      <Avatar name={hunter} tone="gold" size="xl" />
      <h1 className="font-display text-6xl font-bold uppercase tracking-wide text-white">{reveal.hunterId === me ? 'You!' : hunter}</h1>
      <Panel className="w-full text-left">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="font-display text-base font-semibold uppercase tracking-widest text-gold">The risk raised</p>
          <Pill tone={reveal.riskWasReal ? 'mint' : 'muted'}>{reveal.riskWasReal ? '✓ Confirmed real' : 'Not a real risk'}</Pill>
        </div>
        <p className="border-l-2 border-gold pl-4 text-lg text-gray-100 italic">{reveal.riskRaised ? `“${reveal.riskRaised}”` : 'No risk was logged.'}</p>
      </Panel>
      <p className="text-lg text-gray-300">
        {reveal.hunterId === me
          ? myPoints > 0
            ? `You escaped. +${myPoints} points.`
            : 'No hunter bonus this time.'
          : myGuess === reveal.hunterId
            ? `You spotted them! +${myPoints} point${myPoints === 1 ? '' : 's'}.`
            : myGuess
              ? `You guessed ${q.name(myGuess)}. Not this time.`
              : 'You did not guess.'}
      </p>
    </main>
  );
}
