import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export type PillTone = 'gold' | 'solidGold' | 'red' | 'blue' | 'mint' | 'muted';

const TONES: Record<PillTone, string> = {
  gold: 'border-gold/50 bg-gold/10 text-gold',
  solidGold: 'border-gold bg-gold text-ink-950',
  red: 'border-ring-red-bright/60 bg-ring-red/15 text-ring-red-light',
  blue: 'border-ring-blue-bright/60 bg-ring-blue/15 text-ring-blue-light',
  mint: 'border-mint/50 bg-mint/10 text-mint',
  muted: 'border-white/15 bg-white/5 text-gray-300',
};

/** Compact mono tag: VOTED, YOU, RED CORNER... */
export function Pill({ tone = 'muted', className, children }: { tone?: PillTone; className?: string; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-sm font-bold uppercase tracking-wider whitespace-nowrap', TONES[tone], className)}>
      {children}
    </span>
  );
}
