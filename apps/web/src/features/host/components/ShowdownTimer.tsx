'use client';

import { SHOWDOWN_SECONDS } from '@sprint-raid/game';
import { TimerRing } from '@/components/ui/TimerRing';
import { useCountdown } from '@/lib/hooks/use-countdown';

/** The red ring for the current speaker. The server advances the turn when it hits zero. */
export function ShowdownTimer({ endsAt, className }: { endsAt: number; className?: string }) {
  return <TimerRing seconds={useCountdown(endsAt)} total={SHOWDOWN_SECONDS} className={className} />;
}
