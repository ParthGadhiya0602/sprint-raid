import { cx } from '@/lib/cx';

const VIEW = 200;
const STROKE = 12;
const R = (VIEW - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** Red countdown ring, `seconds` left of `total`. Size it with a class (e.g. `size-52 2xl:size-80`). */
export function TimerRing({ seconds, total, label = 'Seconds remaining', className = 'size-48' }: { seconds: number; total: number; label?: string | null; className?: string }) {
  const fraction = total > 0 ? Math.min(1, seconds / total) : 0;
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return (
    <div role="timer" aria-label={`${seconds} seconds remaining`} className={cx('@container relative inline-flex shrink-0 items-center justify-center', className)}>
      <svg viewBox={`0 0 ${VIEW} ${VIEW}`} className="size-full -rotate-90 drop-shadow-[0_0_18px_rgb(220_38_38/0.45)]" aria-hidden>
        <circle cx={VIEW / 2} cy={VIEW / 2} r={R} fill="rgb(20 10 12 / 0.85)" stroke="rgb(255 255 255 / 0.08)" strokeWidth={STROKE} />
        <circle
          cx={VIEW / 2}
          cy={VIEW / 2}
          r={R}
          fill="none"
          stroke="var(--color-ring-red-bright)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
          style={{ transition: 'stroke-dashoffset 250ms linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono leading-none font-bold text-white" style={{ fontSize: '26cqw' }}>
          {clock}
        </span>
        {label && <span className="mt-2 font-display text-sm font-semibold uppercase tracking-widest whitespace-nowrap text-ring-red-light">{label}</span>}
      </div>
    </div>
  );
}
