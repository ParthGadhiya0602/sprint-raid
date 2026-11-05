import type { PublicRetroView } from '@sprint-raid/game';
import type { RetroActions } from '@/lib/realtime/use-retro';

export interface RetroHostProps {
  retro: PublicRetroView;
  actions: RetroActions;
}
