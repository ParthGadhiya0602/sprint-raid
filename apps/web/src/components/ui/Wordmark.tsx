import { cx } from '@/lib/cx';

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx('flex items-center gap-3 font-display text-2xl font-bold uppercase tracking-[0.12em] whitespace-nowrap text-white', className)}>
      <span aria-hidden className="h-7 w-1.5 rounded-sm bg-gold" />
      Sprint Raid
    </span>
  );
}
