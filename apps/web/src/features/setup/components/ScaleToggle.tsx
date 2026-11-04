import type { ScaleId } from '@sprint-raid/game';
import { cx } from '@/lib/cx';

const OPTIONS: Array<{ id: ScaleId; label: string }> = [
  { id: 'fibonacci', label: 'Fibonacci' },
  { id: 'tshirt', label: 'T-shirt' },
];

export function ScaleToggle({ value, onChange, disabled }: { value: ScaleId; onChange?: (scale: ScaleId) => void; disabled?: boolean }) {
  return (
    <div role="group" aria-label="Estimation scale" className="grid h-11 grid-cols-2 gap-1 rounded border border-white/15 bg-ink-950/80 p-1">
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          disabled={disabled}
          onClick={() => onChange?.(o.id)}
          className={cx(
            'rounded font-display text-base font-semibold uppercase tracking-wider whitespace-nowrap transition-colors',
            'focus-visible:outline-2 focus-visible:outline-gold disabled:cursor-default',
            value === o.id ? 'bg-gold text-ink-950' : 'cursor-pointer text-gray-400 hover:text-white disabled:hover:text-gray-400',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
