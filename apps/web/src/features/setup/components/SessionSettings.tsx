import type { ReactNode } from 'react';
import { MAX_SHOWDOWNS, SHOWDOWN_SECONDS } from '@sprint-raid/game';
import { Panel } from '@/components/ui/Panel';

export const THRESHOLD_MIN = 0;
export const THRESHOLD_MAX = 6;

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/10 py-4 last:border-b-0">
      <span className="text-base text-gray-100">{label}</span>
      {children}
    </div>
  );
}

function Stepper({ value, onChange, min, max, label }: { value: number; onChange?: (v: number) => void; min: number; max: number; label: string }) {
  const btn =
    'flex size-10 cursor-pointer items-center justify-center text-lg text-gray-200 hover:text-gold focus-visible:outline-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <div className="flex shrink-0 divide-x divide-white/15 rounded border border-white/15 bg-ink-950/80">
      <button type="button" className={btn} aria-label={`Decrease ${label}`} disabled={!onChange || value <= min} onClick={() => onChange?.(value - 1)}>
        −
      </button>
      <button type="button" className={btn} aria-label={`Increase ${label}`} disabled={!onChange || value >= max} onClick={() => onChange?.(value + 1)}>
        +
      </button>
    </div>
  );
}

/** Only the threshold is sent to the server; the rest are fixed game rules in week 1. */
export function SessionSettings({ threshold, onThresholdChange }: { threshold: number; onThresholdChange: (v: number) => void }) {
  return (
    <Panel title="Session settings">
      <Row label={`Showdown trigger: more than ${threshold} ${threshold === 1 ? 'card' : 'cards'} apart`}>
        <Stepper value={threshold} onChange={onThresholdChange} min={THRESHOLD_MIN} max={THRESHOLD_MAX} label="showdown trigger" />
      </Row>
      <Row label={`Speaker time: ${SHOWDOWN_SECONDS}s`}>
        <Stepper value={SHOWDOWN_SECONDS} min={0} max={0} label="speaker time (fixed)" />
      </Row>
      <Row label={`Max showdowns per story: ${MAX_SHOWDOWNS}`}>
        <Stepper value={MAX_SHOWDOWNS} min={0} max={0} label="max showdowns (fixed)" />
      </Row>
      <Row
        label={
          <span className="flex flex-col">
            Secret Risk Hunter
            <span className="text-sm text-gray-500">Always on in week 1</span>
          </span>
        }
      >
        <span className="flex items-center gap-3">
          <span className="font-display text-lg font-bold text-gold">ON</span>
          <span role="switch" aria-checked aria-readonly aria-label="Secret Risk Hunter (always on)" className="flex h-8 w-14 items-center justify-end rounded bg-gold p-1">
            <span className="size-6 rounded-sm bg-ink-950" />
          </span>
        </span>
      </Row>
    </Panel>
  );
}
