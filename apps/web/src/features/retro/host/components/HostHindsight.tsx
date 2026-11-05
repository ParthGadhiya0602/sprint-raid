'use client';

import { SCALES, numericIndex, type Card } from '@sprint-raid/game';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { cx } from '@/lib/cx';
import { VoteStats } from '@/lib/game/vote-stats';
import type { RetroHostProps } from './types';

export function HostHindsight({ retro, actions }: RetroHostProps) {
  const story = retro.stories[retro.storyIdx];
  const stats = new VoteStats(retro.hindsightVotes ?? {}, retro.scaleId);
  const [picked, setPicked] = useState<Card | null>(null);
  const value = picked ?? stats.suggestedPoints;
  const numeric = SCALES[retro.scaleId].filter((c) => numericIndex(c, retro.scaleId) !== null);

  if (!story) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center">
        <p className="font-display text-5xl font-bold uppercase text-white">Every story scored</p>
        <p className="text-xl text-gray-300">Reveal the leaderboard when the room is ready.</p>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-6 px-6 py-6 2xl:px-10">
      <Panel>
        <p className="font-display text-lg uppercase tracking-widest text-gray-400">
          Hindsight · story {retro.storyIdx + 1} of {retro.stories.length} · groomed at <span className="text-gold">{story.agreedPoints ?? '–'}</span>
          {!story.groomed && ' · not groomed in Sprint Raid, no Oracle points'}
        </p>
        <h1 className="mt-2 text-4xl font-semibold text-white">
          {story.key && <span className="mr-4 font-mono text-gold">{story.key}</span>}
          {story.title}
        </h1>
        <p className="mt-3 text-xl text-gray-300">Knowing what we know now, what was it really?</p>
      </Panel>

      <section className="flex flex-wrap justify-center gap-4">
        {retro.players.map((p) => {
          const voted = retro.votedIds.includes(p.memberId);
          const card = retro.hindsightVotes?.[p.memberId];
          return (
            <div key={p.memberId} className={cx('flex w-36 flex-col items-center gap-3 rounded border p-4', voted ? 'border-gold/60 bg-ink-850' : 'border-white/10 bg-ink-900/60')}>
              <Avatar name={p.name} tone={voted ? 'gold' : 'default'} />
              <span className="font-display text-base uppercase tracking-wide text-white">{p.name}</span>
              <span className={cx('font-display text-5xl font-bold', card ? 'text-gold' : 'text-gray-500')}>{card ?? (voted ? '✓' : '…')}</span>
            </div>
          );
        })}
      </section>

      {retro.hindsightRevealed && (
        <section className="flex flex-col items-center gap-3">
          <p className="font-display text-lg uppercase tracking-widest text-gray-300">Confirm the hindsight value</p>
          <div role="group" aria-label="Hindsight value" className="flex flex-wrap justify-center gap-2">
            {numeric.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={c === value}
                onClick={() => setPicked(c)}
                className={cx(
                  'h-14 min-w-14 cursor-pointer rounded border px-3 font-display text-2xl font-bold',
                  c === value ? 'border-gold bg-gold text-ink-950' : 'border-white/15 bg-ink-850 text-white hover:border-gold',
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </section>
      )}
      <HindsightControls retro={retro} actions={actions} value={value} storyId={story.id} />
    </main>
  );
}

function HindsightControls({ retro, actions, value, storyId }: RetroHostProps & { value: Card | null; storyId: string }) {
  return (
    <div className="mt-auto flex flex-wrap items-center justify-end gap-3">
      <p className="mr-auto font-display text-lg uppercase text-gray-300">{retro.votedIds.length}/{retro.players.length} voted</p>
      <Button size="lg" variant="ghost" onClick={() => actions.act({ type: 'hindsightConfirm', value: null, storyId })}>Skip story</Button>
      {retro.hindsightRevealed ? (
        <Button size="lg" disabled={!value} onClick={() => value && actions.act({ type: 'hindsightConfirm', value, storyId })}>Confirm {value ?? ''}</Button>
      ) : (
        <Button size="lg" disabled={retro.votedIds.length === 0} onClick={() => actions.act({ type: 'hindsightReveal' })}>Reveal votes</Button>
      )}
    </div>
  );
}
