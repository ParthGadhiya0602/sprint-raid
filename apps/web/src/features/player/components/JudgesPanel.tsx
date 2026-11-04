import type { PublicRoomView } from '@sprint-raid/game';
import { Avatar } from '@/components/ui/Avatar';
import { Panel, SectionLabel } from '@/components/ui/Panel';
import { Pill } from '@/components/ui/Pill';
import { cx } from '@/lib/cx';

/** Who has voted (never what). */
export function JudgesPanel({ room, me }: { room: PublicRoomView; me: string }) {
  const voted = new Set(room.votedIds);
  const remaining = room.players.length - voted.size;
  return (
    <Panel className="flex min-w-0 flex-col">
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <SectionLabel>Judges</SectionLabel>
        <Pill tone="gold">
          {voted.size} of {room.players.length} voted
        </Pill>
      </div>
      <ul className="flex flex-col gap-2">
        {room.players.map((p) => (
          <li
            key={p.memberId}
            className={cx(
              'flex items-center gap-3 rounded border px-3 py-2',
              p.memberId === me ? 'border-ring-blue-bright/70 bg-ring-blue/10' : 'border-white/5 bg-ink-850/80',
              !p.connected && 'opacity-50',
            )}
          >
            <Avatar name={p.name} size="sm" />
            <span className="min-w-0 truncate font-display text-base font-semibold uppercase tracking-wide text-white">{p.name}</span>
            {p.memberId === me && <Pill tone="blue">You</Pill>}
            <span className="ml-auto whitespace-nowrap font-mono text-sm font-bold uppercase">
              {voted.has(p.memberId) ? <span className="text-gold">✓ Voted</span> : <span className="text-gray-500">{p.connected ? 'Thinking' : 'Away'}</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between gap-3 border-t border-white/10 pt-3 font-mono text-sm text-gray-400">
        <span>Votes stay hidden until the reveal.</span>
        <span className="whitespace-nowrap font-bold text-gold">{remaining} remaining</span>
      </p>
    </Panel>
  );
}
