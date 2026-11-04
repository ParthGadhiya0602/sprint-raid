import type { PublicRoomView } from '@sprint-raid/game';
import { Panel, SectionLabel } from '@/components/ui/Panel';
import { Pill } from '@/components/ui/Pill';
import { VoteStats } from '@/lib/game/vote-stats';
import { cx } from '@/lib/cx';

const CORNER = {
  red: 'border-ring-red-bright bg-ring-red/15',
  blue: 'border-ring-blue-bright bg-ring-blue/15',
} as const;

/** Everyone's face-up card with names. In a showdown the two fighters take the corners. */
export function RevealedScorecards({ room, me }: { room: PublicRoomView; me: string }) {
  const votes = room.votes ?? {};
  const stats = new VoteStats(votes, room.scaleId);
  const corner = (id: string) => {
    if (room.showdown) return id === room.showdown.high ? 'red' : id === room.showdown.low ? 'blue' : null;
    return stats.corner(id);
  };
  const voters = room.players.filter((p) => votes[p.memberId] !== undefined);
  return (
    <Panel>
      <SectionLabel className="mb-4 text-gold">Scorecards revealed</SectionLabel>
      <ul className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(140px, 1fr))` }}>
        {voters.map((p) => {
          const c = corner(p.memberId);
          const mine = p.memberId === me;
          return (
            <li key={p.memberId} className={cx('flex flex-col items-center gap-1 rounded border-2 px-3 py-3', c ? CORNER[c] : mine ? 'border-gold bg-gold/5' : 'border-white/10 bg-ink-850/80')}>
              <span className={cx('flex max-w-full items-center gap-2 font-display text-base font-semibold uppercase tracking-wide', mine ? 'text-gold' : 'text-gray-300')}>
                <span className="truncate">{p.name}</span>
                {mine && <Pill tone="solidGold" className="px-1 py-0">You</Pill>}
              </span>
              <span className="font-mono text-4xl font-bold text-white">{votes[p.memberId]}</span>
            </li>
          );
        })}
        {voters.length === 0 && <li className="text-base text-gray-400">No votes were cast.</li>}
      </ul>
    </Panel>
  );
}
