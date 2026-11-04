'use client';

import { useEffect, useState } from 'react';

/**
 * Whole seconds left until `endsAt` (epoch ms, from the server clock).
 * shortcut: assumes browser and server clocks agree, fine on one LAN; send a server-time offset if drift shows up.
 */
export function useCountdown(endsAt: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (endsAt === null) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  return endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000));
}
