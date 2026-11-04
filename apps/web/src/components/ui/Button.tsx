import Link from 'next/link';
import type { ButtonHTMLAttributes, ComponentProps } from 'react';
import { cx } from '@/lib/cx';

export type ButtonVariant = 'gold' | 'outline' | 'ghost' | 'red' | 'blue' | 'mint';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

const VARIANTS: Record<ButtonVariant, string> = {
  gold: 'bg-gold text-ink-950 hover:bg-gold-hover shadow-[0_0_24px_rgb(245_183_0/0.25)]',
  outline: 'border border-white/20 bg-ink-850/80 text-gray-100 hover:border-gold hover:text-gold',
  ghost: 'text-gray-300 hover:text-gold',
  red: 'bg-ring-red text-white hover:bg-ring-red-bright',
  blue: 'bg-ring-blue text-white hover:bg-ring-blue-bright',
  mint: 'bg-mint text-ink-950 hover:brightness-110',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-5 text-base',
  lg: 'h-13 px-6 text-lg',
  xl: 'h-16 px-8 text-2xl',
};

export function buttonClasses(variant: ButtonVariant = 'gold', size: ButtonSize = 'md', className?: string): string {
  return cx(
    'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded font-display font-semibold uppercase tracking-wider transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize };

export function Button({ variant, size, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize };

export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses(variant, size, className)} {...props} />;
}
