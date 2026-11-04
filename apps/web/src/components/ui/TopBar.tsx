import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { Wordmark } from './Wordmark';

/** Page header: wordmark left, broadcast info right. */
export function TopBar({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <header className={cx('flex items-center justify-between gap-6 border-b border-white/10 bg-ink-950/70 px-6 py-4 backdrop-blur', className)}>
      <Wordmark />
      {children && <div className="flex min-w-0 items-center gap-4">{children}</div>}
    </header>
  );
}
