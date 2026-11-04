import type { ScaleId, StoryRef } from '@sprint-raid/game';
import { Panel } from '@/components/ui/Panel';
import { Pill } from '@/components/ui/Pill';

export function StoryPanel({ story, scaleId }: { story: StoryRef | null; scaleId: ScaleId }) {
  if (!story) return null;
  return (
    <Panel className="flex min-w-0 flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {story.key && <span className="shrink-0 -skew-x-6 rounded bg-gold px-3 py-1 font-display text-lg font-bold text-ink-950">{story.key}</span>}
          <h1 className="min-w-0 font-display text-2xl font-bold uppercase tracking-wide text-white">{story.title}</h1>
        </div>
        <Pill tone="muted">
          Scale: <span className="text-gold">{scaleId === 'tshirt' ? 'T-shirt' : 'Fibonacci'}</span>
        </Pill>
      </div>
      {story.description && <p className="rounded border border-white/5 bg-ink-950/60 p-4 text-base leading-relaxed whitespace-pre-line text-gray-300">{story.description}</p>}
    </Panel>
  );
}
