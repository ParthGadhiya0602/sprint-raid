import { SHOWDOWN_SECONDS } from '@sprint-raid/game';
import { Pill } from '@/components/ui/Pill';

export function SplitDecisionBanner({ spread, onStartShowdown }: { spread: number; onStartShowdown: () => void }) {
  return (
    <section aria-label="Split decision" className="flex flex-wrap items-center gap-6 rounded border border-ring-red-bright/60 border-l-8 border-l-ring-red-bright bg-ring-red/10 px-6 py-3 2xl:py-5">
      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded border border-ring-red-bright/60 bg-ring-red/20 font-display text-3xl font-bold text-ring-red-light">
        !
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-3 font-display text-3xl font-bold uppercase tracking-wide text-ring-red-bright 2xl:text-5xl">
          Split decision <Pill tone="red">Showdown triggered</Pill>
        </p>
        <p className="text-lg text-gray-200 2xl:text-xl">
          Votes {spread} {spread === 1 ? 'card' : 'cards'} apart — <span className="underline decoration-ring-red-bright underline-offset-4">Outlier Showdown</span>
        </p>
      </div>
      <button
        type="button"
        onClick={onStartShowdown}
        className="flex cursor-pointer items-center gap-4 rounded bg-gold px-5 py-2 text-left 2xl:px-6 2xl:py-3 text-ink-950 shadow-[0_0_30px_rgb(245_183_0/0.35)] hover:bg-gold-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        <span aria-hidden className="text-2xl">🔔</span>
        <span className="flex flex-col">
          <span className="font-display text-xl font-bold uppercase tracking-wide whitespace-nowrap 2xl:text-3xl">Ring the bell — start showdown</span>
          <span className="font-mono text-sm font-bold uppercase">{SHOWDOWN_SECONDS}s per fighter</span>
        </span>
      </button>
    </section>
  );
}
