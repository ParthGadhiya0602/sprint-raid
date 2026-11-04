import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export interface BugSegment {
  label?: string;
  value: ReactNode;
  tone?: 'gold' | 'white' | 'mint';
  mono?: boolean;
}

const TONES = { gold: 'text-gold', white: 'text-white', mint: 'text-mint' } as const;

/** The TV-style info strip in the top-right corner: SCHEDULE | ROOM CODE | JOIN AT | JUDGES. */
export function BroadcastBug({ segments, size = 'md', className }: { segments: BugSegment[]; size?: 'md' | 'lg'; className?: string }) {
  return (
    <dl className={cx('flex divide-x divide-white/10 rounded border border-white/10 bg-ink-900/90', className)}>
      {segments.map((s, i) => (
        <div key={i} className={cx('flex flex-col justify-center', size === 'lg' ? 'px-5 py-2' : 'px-4 py-1.5')}>
          {s.label && <dt className="font-display text-sm uppercase tracking-widest whitespace-nowrap text-gray-400">{s.label}</dt>}
          <dd
            className={cx(
              'font-bold whitespace-nowrap',
              s.mono ? 'font-mono tracking-wider' : 'font-display uppercase tracking-wide',
              size === 'lg' ? 'text-2xl' : 'text-base',
              TONES[s.tone ?? 'white'],
            )}
          >
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
