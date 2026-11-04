import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

/** Inline, user-facing error. Renders nothing without a message. */
export function ErrorBanner({ message, onDismiss, action, className }: { message: string | null | undefined; onDismiss?: () => void; action?: ReactNode; className?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className={cx('flex items-center gap-3 rounded border border-ring-red-bright/60 border-l-4 bg-ring-red/15 px-4 py-3 text-base text-red-100', className)}>
      <span aria-hidden className="font-display text-lg font-bold text-ring-red-light">!</span>
      <p className="min-w-0 flex-1">{message}</p>
      {action}
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss error" className="cursor-pointer rounded px-2 text-lg text-red-200 hover:text-white focus-visible:outline-2 focus-visible:outline-gold">
          ×
        </button>
      )}
    </div>
  );
}
