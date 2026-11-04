import { cx } from '@/lib/cx';

export type AvatarTone = 'default' | 'gold' | 'red' | 'blue';

const TONES: Record<AvatarTone, string> = {
  default: 'border-white/20 bg-ink-800 text-gray-200',
  gold: 'border-gold bg-gold/10 text-gold',
  red: 'border-ring-red-bright bg-ring-red/15 text-ring-red-light',
  blue: 'border-ring-blue-bright bg-ring-blue/15 text-ring-blue-light',
};

const SIZES = { sm: 'size-8 text-sm', md: 'size-12 text-base', lg: 'size-20 text-3xl', xl: 'size-28 text-5xl' } as const;

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] ?? '?').slice(0, 2).toUpperCase();
}

export function Avatar({ name, tone = 'default', size = 'md', className }: { name: string; tone?: AvatarTone; size?: keyof typeof SIZES; className?: string }) {
  return (
    <span aria-hidden className={cx('inline-flex shrink-0 items-center justify-center rounded-full border-2 font-display font-bold', TONES[tone], SIZES[size], className)}>
      {initials(name)}
    </span>
  );
}
