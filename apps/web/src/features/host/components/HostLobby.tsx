'use client';

import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { FacilitatorControls } from './FacilitatorControls';
import type { HostPhaseProps } from './types';

const VISIBLE_STORIES = 8;

export function HostLobby({ room, actions, joinUrl }: HostPhaseProps) {
  const [showAll, setShowAll] = useState(false);
  const connected = room.players.filter((p) => p.connected);
  return (
    <>
      <main className="flex flex-1 flex-col gap-6 px-6 py-6 2xl:gap-10 2xl:px-10 2xl:py-10">
        <section className="flex flex-col items-center gap-2 text-center">
          <p className="font-display text-xl uppercase tracking-widest text-gray-300 2xl:text-2xl">
            Join at <span className="font-mono font-bold text-mint normal-case">{joinUrl.replace(/^https?:\/\//, '')}</span>
          </p>
          <p className="font-mono text-8xl font-extrabold tracking-[0.2em] text-gold drop-shadow-[0_0_30px_rgb(245_183_0/0.35)] 2xl:text-9xl">{room.code}</p>
        </section>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Panel title={`Judges in the ring (${connected.length})`}>
            {room.players.length === 0 ? (
              <p className="text-lg text-gray-400">Waiting for judges to join…</p>
            ) : (
              <ul className="flex flex-wrap gap-3">
                {room.players.map((p) => (
                  <li key={p.memberId} className={`flex items-center gap-3 rounded border border-white/10 bg-ink-850 py-2 pr-5 pl-2 ${p.connected ? '' : 'opacity-50'}`}>
                    <Avatar name={p.name} size="sm" />
                    <span className="font-display text-xl font-semibold uppercase tracking-wide whitespace-nowrap text-white">{p.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title={`Fight card (${room.stories.length} ${room.stories.length === 1 ? 'story' : 'stories'})`}>
            {room.stories.length === 0 ? (
              <p className="text-lg text-gray-400">No stories to groom. Import a CSV on the setup page, then reopen this room.</p>
            ) : (
              <>
                <ol className="flex flex-col gap-2">
                  {(showAll ? room.stories : room.stories.slice(0, VISIBLE_STORIES)).map((s, i) => (
                    <li key={s.id} className="flex gap-4 text-lg">
                      <span className="w-8 shrink-0 font-mono text-gray-500">{String(i + 1).padStart(2, '0')}</span>
                      {s.key && <span className="shrink-0 font-mono font-bold text-gold">{s.key}</span>}
                      <span className="truncate text-gray-100">{s.title}</span>
                    </li>
                  ))}
                </ol>
                {room.stories.length > VISIBLE_STORIES && (
                  <Button variant="ghost" className="mt-3" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
                    {showAll ? 'Show less' : `Show all ${room.stories.length} stories`}
                  </Button>
                )}
              </>
            )}
          </Panel>
        </div>
      </main>
      <FacilitatorControls status={connected.length === 0 ? 'Waiting for judges' : `${connected.length} ${connected.length === 1 ? 'judge' : 'judges'} ready`}>
        <Button size="lg" disabled={room.stories.length === 0} onClick={() => actions.act({ type: 'startStory', storyIdx: 0 })}>
          Start story 1
        </Button>
      </FacilitatorControls>
    </>
  );
}
