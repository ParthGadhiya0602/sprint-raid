'use client';

import { MAX_TEXT, type PublicRetroCard } from '@sprint-raid/game';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { TextInput } from '@/components/ui/TextInput';
import { nameOf } from '../../shared/retro-meta';
import { ColumnsBoard } from './ColumnsBoard';
import type { RetroHostProps } from './types';

/** Top-voted cards become actions, each with an optional owner. */
export function ActionsPanel({ retro, actions }: RetroHostProps) {
  const [draft, setDraft] = useState<{ text: string; cardId: string | null; ownerId: string }>({ text: '', cardId: null, ownerId: '' });

  // Pre-fill from the most-voted card once counts arrive.
  useEffect(() => {
    if (!retro.dotCounts || draft.text) return;
    const top = [...retro.cards].sort((a, b) => (retro.dotCounts![b.id] ?? 0) - (retro.dotCounts![a.id] ?? 0))[0];
    if (top && !retro.actions.length) setDraft((d) => ({ ...d, text: top.text, cardId: top.id }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retro.dotCounts]);

  function promote(card: PublicRetroCard) {
    setDraft((d) => ({ ...d, text: card.text, cardId: card.id }));
  }

  function add(e: FormEvent) {
    e.preventDefault();
    if (!draft.text.trim()) return;
    actions.act({ type: 'addAction', text: draft.text, ownerId: draft.ownerId || null, cardId: draft.cardId });
    setDraft({ text: '', cardId: null, ownerId: '' });
  }

  return (
    <main className="grid flex-1 items-start gap-6 px-6 py-6 2xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] 2xl:px-10">
      <ColumnsBoard retro={retro} onPromote={promote} />
      <Panel title="Action items">
        <form onSubmit={add} className="flex flex-col gap-3">
          <TextInput value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value, cardId: draft.cardId })} maxLength={MAX_TEXT} placeholder="Freeze scope after day 2" aria-label="Action" />
          <select
            value={draft.ownerId}
            onChange={(e) => setDraft({ ...draft, ownerId: e.target.value })}
            aria-label="Owner"
            className="h-11 rounded border border-white/15 bg-ink-950/80 px-3 text-base text-white focus:border-gold focus:outline-none"
          >
            <option value="">No owner</option>
            {retro.players.map((p) => (
              <option key={p.memberId} value={p.memberId}>{p.name}</option>
            ))}
          </select>
          <Button type="submit" disabled={!draft.text.trim()}>Add action</Button>
        </form>
        <ul className="mt-5 flex flex-col gap-3">
          {retro.actions.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 rounded border border-white/10 bg-ink-950/60 p-3 text-base">
              <p className="min-w-0 text-gray-100">
                {a.text}
                {a.ownerId && <span className="ml-2 font-display uppercase text-gold">— {nameOf(retro, a.ownerId)}</span>}
              </p>
              <button type="button" onClick={() => actions.act({ type: 'removeAction', actionId: a.id })} className="shrink-0 cursor-pointer text-gray-400 hover:text-ring-red-light">
                Remove
              </button>
            </li>
          ))}
          {retro.actions.length === 0 && <li className="text-base text-gray-400">No actions yet. Promote a top-voted card.</li>}
        </ul>
      </Panel>
    </main>
  );
}
