import type { Card, Player, ScaleId } from '@sprint-raid/game';
import { cardCaption } from '@/lib/game/cards';
import { cx } from '@/lib/cx';

type Corner = 'red' | 'blue' | null;

interface ScorecardsRowProps {
  players: Player[];
  scaleId: ScaleId;
  /** null = face down (voting): only who has voted is shown. */
  votes: Record<string, Card> | null;
  votedIds: string[];
  cornerOf?: (memberId: string) => Corner;
}

const CORNER_STYLES = {
  red: { card: 'border-ring-red-bright shadow-[0_0_28px_rgb(220_38_38/0.35)] border-b-8', text: 'text-ring-red-light', tag: 'bg-ring-red', label: 'Red corner', sub: 'Highest vote' },
  blue: { card: 'border-ring-blue-bright shadow-[0_0_28px_rgb(37_99_235/0.35)] border-b-8', text: 'text-ring-blue-light', tag: 'bg-ring-blue', label: 'Blue corner', sub: 'Lowest vote' },
} as const;

/** One tall scorecard per judge, face down while voting and face up after the reveal. */
export function ScorecardsRow({ players, scaleId, votes, votedIds, cornerOf }: ScorecardsRowProps) {
  const voted = new Set(votedIds);
  const shown = votes ? players.filter((p) => votes[p.memberId] !== undefined) : players;
  return (
    <ul className="grid gap-4 pt-5 2xl:gap-6" style={{ gridTemplateColumns: `repeat(${Math.max(shown.length, 3)}, minmax(0, 1fr))` }} aria-label="Scorecards">
      {shown.map((p, i) => {
        const card = votes?.[p.memberId];
        const corner = cornerOf?.(p.memberId) ?? null;
        const style = corner ? CORNER_STYLES[corner] : null;
        return (
          <li
            key={p.memberId}
            className={cx(
              'relative flex h-52 min-w-0 flex-col rounded border-2 bg-ink-900/90 p-3 2xl:h-96 2xl:p-6',
              style?.card ?? (votes ? 'border-white/10' : voted.has(p.memberId) ? 'border-gold/50' : 'border-dashed border-white/15'),
            )}
          >
            {style && (
              <span className={cx('absolute -top-4 left-4 -skew-x-6 rounded px-3 py-0.5 font-display text-sm font-bold uppercase tracking-widest whitespace-nowrap text-white', style.tag)}>
                {style.label}
              </span>
            )}
            <p className={cx('font-mono text-sm font-bold uppercase', style?.text ?? 'text-gray-400')}>Judge {String(i + 1).padStart(2, '0')}</p>
            {votes && <p className={cx('font-mono text-sm uppercase', style?.text)}>{style?.sub ?? '\u00a0'}</p>}
            <div className="flex flex-1 flex-col items-center justify-center gap-1">
              {votes ? (
                <>
                  <span className="font-display text-6xl leading-none font-bold text-white 2xl:text-9xl">{card}</span>
                  <span className={cx('font-mono text-sm font-bold uppercase tracking-widest', style?.text ?? 'text-gray-400')}>{cardCaption(card ?? '', scaleId)}</span>
                </>
              ) : voted.has(p.memberId) ? (
                <>
                  <span aria-hidden className="flex size-20 items-center justify-center rounded border-2 border-gold/60 bg-[repeating-linear-gradient(45deg,rgb(245_183_0/0.12)_0_6px,transparent_6px_12px)] text-4xl text-gold 2xl:size-28">
                    ✓
                  </span>
                  <span className="mt-2 font-mono text-sm font-bold uppercase tracking-widest text-gold">Voted</span>
                </>
              ) : (
                <span className="font-mono text-sm uppercase tracking-widest text-gray-500">{p.connected ? 'Thinking…' : 'Away'}</span>
              )}
            </div>
            <p className="truncate border-t border-white/10 pt-2 text-center font-display text-xl font-bold uppercase tracking-wide text-white 2xl:pt-3 2xl:text-3xl">{p.name}</p>
          </li>
        );
      })}
    </ul>
  );
}
