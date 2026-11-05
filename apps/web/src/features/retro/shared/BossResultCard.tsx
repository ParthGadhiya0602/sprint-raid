import type { BossResult } from '@sprint-raid/game';
import { cx } from '@/lib/cx';

/** Simple sprint result; the full Boss mode arrives in week 3. */
export function BossResultCard({ boss, size = 'lg' }: { boss: BossResult; size?: 'md' | 'lg' }) {
  const remaining = Math.max(0, boss.committed - boss.done);
  const pct = boss.committed > 0 ? Math.min(100, Math.round((remaining / boss.committed) * 100)) : 0;
  return (
    <section className="flex w-full max-w-4xl flex-col items-center gap-6 text-center">
      <p className="font-display text-xl uppercase tracking-widest text-gray-300">{boss.sprintName}</p>
      <p className={cx('font-display font-bold uppercase', size === 'lg' ? 'text-8xl' : 'text-5xl', boss.defeated ? 'text-mint' : 'text-ring-red-light')}>
        {boss.defeated ? 'Defeated' : 'Escaped'}
      </p>
      <div className="w-full">
        <div className="h-6 w-full overflow-hidden rounded-sm border border-white/15 bg-ink-950" role="progressbar" aria-label="Boss HP left" aria-valuemin={0} aria-valuemax={boss.committed} aria-valuenow={remaining}>
          <div className="h-full bg-ring-red-bright transition-[width] duration-700" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-3 font-mono text-lg text-gray-300">
          {boss.done} / {boss.committed} HP dealt · {remaining} HP left
        </p>
      </div>
    </section>
  );
}
