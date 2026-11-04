import type { InputHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        'h-11 w-full min-w-0 rounded border border-white/15 bg-ink-950/80 px-4 text-base text-white placeholder:text-gray-500',
        'focus:border-gold focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40',
        className,
      )}
      {...props}
    />
  );
}
