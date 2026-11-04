import type { PublicRoomView } from '@sprint-raid/game';
import { initials } from '@/components/ui/Avatar';
import { BroadcastBug } from '@/components/ui/BroadcastBug';
import { TopBar } from '@/components/ui/TopBar';
import { RoomQueries } from '@/lib/game/room-queries';

export function PlayerHeader({ room, me, connected, onSwitchName }: { room: PublicRoomView; me: string; connected: boolean; onSwitchName: () => void }) {
  const q = new RoomQueries(room);
  const name = q.name(me);
  return (
    <TopBar>
      <BroadcastBug
        className="hidden md:flex"
        segments={[
          { value: room.phase === 'ended' ? 'Session complete' : q.bout },
          { value: `ROOM ${room.code}`, tone: 'gold', mono: true },
          { value: `${initials(name)} - ${name}` },
        ]}
      />
      <span className="flex items-center gap-2 whitespace-nowrap text-sm text-gray-400">
        <span aria-hidden className={connected ? 'size-2 rounded-full bg-mint' : 'animate-live size-2 rounded-full bg-ring-red-bright'} />
        {connected ? 'Live' : 'Reconnecting'}
      </span>
      <button type="button" onClick={onSwitchName} className="cursor-pointer text-sm whitespace-nowrap text-gray-400 underline hover:text-gold focus-visible:outline-2 focus-visible:outline-gold">
        Switch name
      </button>
    </TopBar>
  );
}
