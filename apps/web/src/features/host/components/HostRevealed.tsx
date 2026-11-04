'use client';

import { MAX_SHOWDOWNS } from '@sprint-raid/game';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { VoteStats } from '@/lib/game/vote-stats';
import { FacilitatorControls } from './FacilitatorControls';
import { ScorecardsRow } from './ScorecardsRow';
import { SplitDecisionBanner } from './SplitDecisionBanner';
import { StoryBar, StoryBarAside } from './StoryBar';
import type { HostPhaseProps } from './types';
import { VoteSpread } from './VoteSpread';

export function HostRevealed({ room, actions }: HostPhaseProps) {
  const votes = room.votes ?? {};
  const stats = new VoteStats(votes, room.scaleId);
  const [points, setPoints] = useState(() => stats.suggestedPoints ?? stats.numericCards[0]);
  const split = stats.canShowdown(room.threshold, room.showdownsUsed);
  return (
    <>
      <main className="flex flex-1 flex-col gap-5 px-6 py-5 2xl:gap-8 2xl:px-10 2xl:py-8">
        <StoryBar room={room} aside={<StoryBarAside label="Scale" value={room.scaleId === 'tshirt' ? 'T-shirt' : 'Fibonacci'} />} />
        <ScorecardsRow players={room.players} scaleId={room.scaleId} votes={votes} votedIds={room.votedIds} cornerOf={(id) => stats.corner(id)} />
        {split && <SplitDecisionBanner spread={stats.spread} onStartShowdown={() => actions.act({ type: 'startShowdown' })} />}
        <VoteSpread room={room} />
      </main>
      <FacilitatorControls status={`Showdowns used: ${room.showdownsUsed} of ${MAX_SHOWDOWNS}`}>
        <label className="flex items-center gap-2">
          <span className="font-display text-base uppercase tracking-wider text-gray-300">Points</span>
          <select
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            className="h-13 cursor-pointer rounded border border-white/20 bg-ink-850 px-3 font-mono text-lg font-bold text-white focus:border-gold focus:outline-none"
          >
            {stats.numericCards.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <Button size="lg" variant="mint" onClick={() => actions.act({ type: 'agree', points })}>
          Agree {points}
        </Button>
        <Button size="lg" variant="outline" onClick={() => actions.act({ type: 'park' })}>
          Park story
        </Button>
      </FacilitatorControls>
    </>
  );
}
