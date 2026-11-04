import { Avatar } from '@/components/ui/Avatar';
import { Panel } from '@/components/ui/Panel';
import type { PlayerPhaseProps } from './types';

export function LobbyView({ room, me }: PlayerPhaseProps) {
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-4 py-14 text-center">
      <div>
        <p className="font-display text-base uppercase tracking-widest text-gray-400">Room code</p>
        <p className="font-mono text-6xl font-extrabold tracking-[0.2em] text-gold">{room.code}</p>
      </div>
      <h1 className="font-display text-4xl font-bold uppercase tracking-wide text-white">You&apos;re in the ring</h1>
      <Panel title={`Judges in the room (${room.players.filter((p) => p.connected).length})`} className="w-full text-left">
        <ul className="flex flex-wrap gap-3">
          {room.players.map((p) => (
            <li key={p.memberId} className="flex items-center gap-2 rounded border border-white/10 bg-ink-850/80 py-1.5 pr-4 pl-1.5">
              <Avatar name={p.name} size="sm" tone={p.memberId === me ? 'gold' : 'default'} />
              <span className="font-display text-base font-semibold uppercase tracking-wide whitespace-nowrap text-white">{p.name}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <p className="flex items-center gap-3 text-lg text-gray-300">
        <span aria-hidden className="animate-live size-2.5 rounded-full bg-gold" />
        Waiting for the facilitator…
      </p>
    </main>
  );
}
