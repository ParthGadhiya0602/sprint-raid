import { SCALES, type Card, type ScaleId } from '@sprint-raid/game';
import { cardCaption } from '@/lib/game/cards';
import { cx } from '@/lib/cx';

/** The player's row of scorecards. Clicking votes; clicking another card changes the vote. */
export function ScorecardPicker({ scaleId, myVote, onVote }: { scaleId: ScaleId; myVote: Card | null; onVote: (card: Card) => void }) {
  const cards = SCALES[scaleId];
  return (
    <div role="group" aria-label="Your scorecard" className="grid gap-3 pt-4" style={{ gridTemplateColumns: `repeat(${cards.length}, minmax(0, 1fr))` }}>
      {cards.map((card) => {
        const selected = card === myVote;
        return (
          <button
            key={card}
            type="button"
            aria-pressed={selected}
            aria-label={`Vote ${card === '☕' ? 'pass' : card === '?' ? 'needs clarity' : card}`}
            onClick={() => onVote(card)}
            className={cx(
              'relative flex h-32 min-w-0 cursor-pointer flex-col items-center justify-center gap-2 rounded border bg-ink-850/90 transition',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
              selected ? 'z-10 -translate-y-1 border-2 border-gold shadow-[0_0_28px_rgb(245_183_0/0.3)]' : 'border-white/10 hover:-translate-y-0.5 hover:border-white/30',
            )}
          >
            {selected && (
              <span className="absolute -top-3 rounded-sm bg-gold px-2 py-0.5 font-mono text-sm font-bold uppercase whitespace-nowrap text-ink-950">Your vote</span>
            )}
            <span className={cx('font-display text-5xl font-bold', selected ? 'text-gold' : 'text-white')}>{card}</span>
            <span className={cx('font-mono text-sm font-bold uppercase tracking-wider', selected ? 'text-gold' : 'text-gray-400')}>{cardCaption(card, scaleId)}</span>
          </button>
        );
      })}
    </div>
  );
}
