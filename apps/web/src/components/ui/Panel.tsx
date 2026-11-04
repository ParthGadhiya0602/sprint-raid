import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/lib/cx';

type PanelProps = HTMLAttributes<HTMLElement> & { title?: ReactNode; aside?: ReactNode };

/** Dark broadcast panel with an optional gold-barred title row. */
export function Panel({ title, aside, className, children, ...props }: PanelProps) {
  return (
    <section className={cx('rounded border border-white/10 bg-ink-900/85 p-5 backdrop-blur-sm', className)} {...props}>
      {(title || aside) && (
        <header className="mb-4 flex items-center justify-between gap-4">
          {title && <h2 className="font-display text-xl font-bold uppercase tracking-wider whitespace-nowrap text-white">{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}

/** Small uppercase section label with the gold tick from the designs. */
export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx('flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-widest whitespace-nowrap text-gray-200', className)}>
      <span aria-hidden className="h-4 w-1 rounded-sm bg-gold" />
      {children}
    </p>
  );
}
