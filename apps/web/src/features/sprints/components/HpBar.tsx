/** Done / committed HP as a segmented gold bar. Done can exceed committed when scope was added. */
export function HpBar({ done, committed, label }: { done: number; committed: number; label?: string }) {
  const pct = committed > 0 ? Math.min(100, Math.round((done / committed) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div
        className="h-3 w-full overflow-hidden rounded-sm border border-white/10 bg-ink-950"
        role="progressbar"
        aria-label={label ?? 'Sprint progress'}
        aria-valuemin={0}
        aria-valuemax={committed}
        aria-valuenow={done}
      >
        <div className="h-full bg-gold transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="font-mono text-sm text-gray-300">
        {done} / {committed} HP done
      </p>
    </div>
  );
}

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
