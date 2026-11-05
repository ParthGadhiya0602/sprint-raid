'use client';

import type { StoryRef } from '@sprint-raid/game';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Panel } from '@/components/ui/Panel';
import { Pill } from '@/components/ui/Pill';
import type { useSprints } from '../hooks/use-sprints';
import { CreateSprintDialog } from './CreateSprintDialog';
import { formatDay, HpBar } from './HpBar';

interface Props {
  teamId: string;
  sprints: ReturnType<typeof useSprints>;
  stories: StoryRef[];
  /** Wired in by the retro feature; absent until then. */
  onStartRetro?: (sprintId: string) => Promise<void>;
}

export function SprintsPanel({ teamId, sprints, stories, onStartRetro }: Props) {
  const [creating, setCreating] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);

  async function startRetro(sprintId: string) {
    if (!onStartRetro || starting) return;
    setStarting(sprintId);
    try {
      await onStartRetro(sprintId);
    } finally {
      setStarting(null);
    }
  }
  const list = sprints.sprints ?? [];

  return (
    <Panel title="Sprints" aside={<Button size="sm" variant="outline" onClick={() => setCreating(true)}>New sprint</Button>}>
      <ErrorBanner message={sprints.error} onDismiss={sprints.dismissError} className="mb-4" />
      {sprints.sprints?.length === 0 && (
        <p className="text-base text-gray-400">No sprints yet. Create one from groomed stories, or send one from your Jira board.</p>
      )}
      <ul className="flex flex-col gap-4">
        {list.map((s) => (
          <li key={s.id} className="flex flex-col gap-3 rounded border border-white/10 bg-ink-950/60 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/t/${teamId}/sprints/${s.id}`} className="block truncate font-display text-lg font-semibold uppercase tracking-wide text-white hover:text-gold">
                  {s.name}
                </Link>
                <p className="text-sm text-gray-400">
                  {formatDay(s.startsAt)} – {formatDay(s.endsAt)} · {s.doneCount}/{s.storyCount} stories
                </p>
              </div>
              <Pill tone={s.source === 'jira' ? 'blue' : 'muted'}>{s.source === 'jira' ? 'Jira' : 'CSV'}</Pill>
            </div>
            <HpBar done={s.done} committed={s.committed} label={`${s.name} progress`} />
            <div className="flex justify-end">
              <Button size="sm" disabled={!onStartRetro || starting !== null} onClick={() => void startRetro(s.id)}>
                {starting === s.id ? 'Opening...' : 'Start retro'}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <CreateSprintDialog open={creating} onClose={() => setCreating(false)} stories={stories} onCreate={sprints.createManual} />
    </Panel>
  );
}
