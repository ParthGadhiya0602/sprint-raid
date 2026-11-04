import type { PublicRoomView } from '@sprint-raid/game';
import { BroadcastBug } from '@/components/ui/BroadcastBug';
import { TopBar } from '@/components/ui/TopBar';
import { RoomQueries } from '@/lib/game/room-queries';

export function HostHeader({ room, joinUrl, connected }: { room: PublicRoomView; joinUrl: string; connected: boolean }) {
  const q = new RoomQueries(room);
  const judges = q.connectedPlayers.length;
  return (
    <TopBar className="px-6 2xl:px-10">
      {!connected && (
        <span className="flex items-center gap-2 font-display text-base uppercase whitespace-nowrap text-ring-red-light">
          <span aria-hidden className="animate-live size-2.5 rounded-full bg-ring-red-bright" /> Reconnecting
        </span>
      )}
      <BroadcastBug
        size="lg"
        segments={[
          { label: room.phase === 'ended' ? 'Session' : 'Schedule', value: room.phase === 'ended' ? 'Complete' : q.bout, tone: 'gold' },
          { label: 'Room code', value: room.code, mono: true },
          { label: 'Join at', value: joinUrl.replace(/^https?:\/\//, ''), tone: 'mint', mono: true },
          { label: 'Participants', value: `${judges} ${judges === 1 ? 'judge' : 'judges'}` },
        ]}
      />
    </TopBar>
  );
}
