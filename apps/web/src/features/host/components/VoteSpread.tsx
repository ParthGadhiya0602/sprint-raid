import { numericIndex, type PublicRoomView } from '@sprint-raid/game';
import { VoteStats } from '@/lib/game/vote-stats';
import { cx } from '@/lib/cx';

/** Strip of every card on the scale with how many judges picked it. */
export function VoteSpread({ room }: { room: PublicRoomView }) {
  const stats = new VoteStats(room.votes ?? {}, room.scaleId);
  const max = Math.max(1, ...stats.distribution.map((d) => d.count));
  return (
    <section aria-label="Vote spread" className="flex items-end gap-4 rounded border border-white/10 bg-ink-900/80 px-6 py-2">
      <p className="self-center font-display text-base font-semibold uppercase tracking-widest whitespace-nowrap text-gray-400">Vote spread</p>
      <ol className="flex flex-1 items-end gap-2">
        {stats.distribution.map(({ card, count }) => (
          <li key={card} className="flex flex-1 flex-col items-center gap-1" aria-label={`${card}: ${count} ${count === 1 ? 'vote' : 'votes'}`}>
            <span className="font-mono text-sm font-bold text-gray-300">{count || ''}</span>
            <span
              className={cx('w-full rounded-sm', count ? (numericIndex(card, room.scaleId) === null ? 'bg-gray-500' : 'bg-gold') : 'bg-white/10')}
              style={{ height: 4 + (count / max) * 16 }}
            />
            <span className="font-mono text-sm font-bold text-gray-400">{card}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
