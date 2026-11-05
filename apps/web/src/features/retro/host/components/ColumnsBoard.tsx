'use client';

import type { PublicRetroCard } from '@sprint-raid/game';
import { Button } from '@/components/ui/Button';
import { cx } from '@/lib/cx';
import { COLUMNS, nameOf } from '../../shared/retro-meta';
import type { RetroHostProps } from './types';

/**
 * Big-screen three columns. During `columns` and `dotVote` cards appear live without counts;
 * from `actions` on, cards sort by votes and can be promoted to actions.
 */
export function ColumnsBoard({ retro, onPromote }: Pick<RetroHostProps, 'retro'> & { onPromote?: (card: PublicRetroCard) => void }) {
  const counts = retro.dotCounts;
  const voters = retro.players.length;
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {COLUMNS.map((col) => {
        let cards = retro.cards.filter((c) => c.column === col.key);
        if (counts) cards = [...cards].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0));
        return (
          <section key={col.key} className={cx('flex flex-col gap-3 rounded border border-white/10 border-t-4 bg-ink-900/85 p-4', col.accent)}>
            <header className="flex items-center justify-between gap-3">
              <h2 className={cx('font-display text-2xl font-bold uppercase tracking-wider whitespace-nowrap', col.text)}>{col.title}</h2>
              <span className="font-mono text-base whitespace-nowrap text-gray-400">{cards.length} {cards.length === 1 ? 'card' : 'cards'}</span>
            </header>
            <ul className="flex flex-col gap-3">
              {cards.map((c) => (
                <li key={c.id} className="flex animate-[sr-pop_400ms_ease-out] flex-col gap-2 rounded border border-white/10 bg-ink-950/70 p-3">
                  <p className="text-lg text-gray-100">{c.text}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-gray-400">{c.anonymous ? 'Anonymous' : nameOf(retro, c.authorId)}</span>
                    <span className="flex items-center gap-2">
                      {counts && <span className={cx('rounded border px-2 font-mono text-base font-bold whitespace-nowrap', col.text)}>▲ {counts[c.id] ?? 0}</span>}
                      {onPromote && !retro.actions.some((a) => a.cardId === c.id) && (
                        <Button size="sm" variant="outline" onClick={() => onPromote(c)}>To action</Button>
                      )}
                    </span>
                  </div>
                </li>
              ))}
              {cards.length === 0 && <li className="text-base text-gray-500">No cards yet.</li>}
            </ul>
          </section>
        );
      })}
      {retro.phase === 'dotVote' && <p className="text-base text-gray-400 lg:col-span-3">{voters} players voting. Totals stay hidden until voting closes.</p>}
    </div>
  );
}
