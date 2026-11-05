import type { PublicRetroView } from '@sprint-raid/game';
import { BroadcastBug } from '@/components/ui/BroadcastBug';
import { TopBar } from '@/components/ui/TopBar';
import { PHASE_TITLES } from './retro-meta';

export function RetroHeader({ retro, connected, extra }: { retro: PublicRetroView; connected: boolean; extra?: { label: string; value: string } }) {
  const online = retro.players.filter((p) => p.connected).length;
  return (
    <TopBar className="px-6 2xl:px-10">
      {!connected && (
        <span className="flex items-center gap-2 font-display text-base uppercase whitespace-nowrap text-ring-red-light">
          <span aria-hidden className="animate-live size-2.5 rounded-full bg-ring-red-bright" /> Reconnecting
        </span>
      )}
      <BroadcastBug
        className="hidden md:flex"
        segments={[
          { label: 'Retro', value: retro.boss.sprintName, tone: 'gold' },
          { label: 'Now', value: PHASE_TITLES[retro.phase] },
          { label: 'Room code', value: retro.code, mono: true },
          ...(extra ? [{ label: extra.label, value: extra.value, tone: 'mint' as const, mono: true }] : []),
          { label: 'Here', value: `${online}` },
        ]}
      />
    </TopBar>
  );
}
