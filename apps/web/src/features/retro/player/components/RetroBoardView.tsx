'use client';

import { DOTS_PER_PLAYER, MAX_TEXT, type PublicRetroCard, type RetroColumn } from '@sprint-raid/game';
import { useState, type FormEvent } from 'react';
import { cx } from '@/lib/cx';
import { COLUMNS, nameOf } from '../../shared/retro-meta';
import type { RetroPlayerProps } from './types';

/** Three columns: add cards during `columns`, spend 3 votes during `dotVote`. */
export function RetroBoardView({ retro, actions }: RetroPlayerProps) {
  const voting = retro.phase === 'dotVote';
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      {voting && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded border border-white/10 bg-ink-900/85 p-4">
          <p className="font-display text-xl font-bold uppercase tracking-wider text-white">Your votes: {retro.dotsLeft} left</p>
          <div className="flex gap-2" aria-hidden>
            {Array.from({ length: DOTS_PER_PLAYER }, (_, i) => (
              <span key={i} className={cx('size-5 rounded-full border-2 border-gold', i < retro.myDots.length && 'bg-gold')} />
            ))}
          </div>
          <p className="w-full text-base text-gray-400">Click a card to vote, click again to take it back. Totals appear when voting closes.</p>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        {COLUMNS.map((col) => (
          <Column
            key={col.key}
            column={col}
            cards={retro.cards.filter((c) => c.column === col.key)}
            voting={voting}
            myDots={retro.myDots}
            dotsLeft={retro.dotsLeft}
            authorName={(id) => nameOf(retro, id)}
            actions={actions}
          />
        ))}
      </div>
    </main>
  );
}

interface ColumnProps {
  column: (typeof COLUMNS)[number];
  cards: PublicRetroCard[];
  voting: boolean;
  myDots: string[];
  dotsLeft: number;
  authorName: (id: string) => string;
  actions: RetroPlayerProps['actions'];
}

function Column({ column, cards, voting, myDots, dotsLeft, authorName, actions }: ColumnProps) {
  const [text, setText] = useState('');
  const [anonymous, setAnonymous] = useState(column.key === 'notWell');

  function add(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    actions.addCard(column.key as RetroColumn, text, anonymous);
    setText('');
  }

  return (
    <section className={cx('flex flex-col gap-4 rounded border border-white/10 border-t-4 bg-ink-900/85 p-4', column.accent)}>
      <h2 className={cx('font-display text-2xl font-bold uppercase tracking-wider', column.text)}>{column.title}</h2>
      {!voting && (
        <form onSubmit={add} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={MAX_TEXT}
              placeholder="Add a card"
              aria-label={`Add a card to ${column.title}`}
              className="h-11 min-w-0 flex-1 rounded border border-white/15 bg-ink-950/80 px-3 text-base text-white placeholder:text-gray-500 focus:border-gold focus:outline-none"
            />
            <button type="submit" aria-label="Add card" className="h-11 w-11 shrink-0 cursor-pointer rounded border border-white/15 bg-ink-800 text-xl text-white hover:border-gold">+</button>
          </div>
          <label className="flex items-center gap-2 text-base text-gray-400">
            <input type="checkbox" className="size-4 accent-gold" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
            Post anonymously
          </label>
        </form>
      )}
      <ul className="flex flex-col gap-3">
        {cards.map((c) => {
          const dotted = myDots.includes(c.id);
          const canDot = voting && (dotted || dotsLeft > 0);
          return (
            <li key={c.id}>
              <div
                role={voting ? 'button' : undefined}
                tabIndex={voting ? 0 : undefined}
                aria-pressed={voting ? dotted : undefined}
                onClick={() => voting && canDot && (dotted ? actions.undot(c.id) : actions.dot(c.id))}
                onKeyDown={(e) => voting && canDot && (e.key === 'Enter' || e.key === ' ') && (dotted ? actions.undot(c.id) : actions.dot(c.id))}
                className={cx(
                  'flex flex-col gap-2 rounded border bg-ink-950/70 p-3 text-base',
                  dotted ? 'border-gold shadow-[0_0_18px_rgb(245_183_0/0.2)]' : 'border-white/10',
                  voting && canDot && 'cursor-pointer hover:border-gold/60',
                )}
              >
                <p className="text-gray-100">{c.text}</p>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-gray-400">{c.mine ? 'Yours' : c.anonymous ? 'Anonymous' : c.authorId ? authorName(c.authorId) : ''}</span>
                  {voting && dotted && <span className="font-mono font-bold text-gold">● Voted</span>}
                  {!voting && c.mine && (
                    <button type="button" onClick={() => actions.deleteCard(c.id)} className="cursor-pointer text-gray-400 hover:text-ring-red-light">
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
        {cards.length === 0 && <li className="text-base text-gray-500">No cards yet.</li>}
      </ul>
    </section>
  );
}
