'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BroadcastBug } from '@/components/ui/BroadcastBug';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CenteredMessage } from '@/components/ui/CenteredMessage';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Panel } from '@/components/ui/Panel';
import { TopBar } from '@/components/ui/TopBar';
import { api } from '@/lib/api';
import { saveBlob } from '@/lib/download/save-blob';
import { errorMessage } from '@/lib/errors';
import { SprintsPanel } from '../../sprints/components/SprintsPanel';
import { useSprints } from '../../sprints/hooks/use-sprints';
import { useFacilitatorKey } from '../hooks/use-facilitator-key';
import { useRoster } from '../hooks/use-roster';
import { useStories } from '../hooks/use-stories';
import { useTeam } from '../hooks/use-team';
import { ExtensionPanel } from './ExtensionPanel';
import { FacilitatorLinkPanel } from './FacilitatorLinkPanel';
import { RosterEditor } from './RosterEditor';
import { ScaleToggle } from './ScaleToggle';
import { SessionSettings } from './SessionSettings';
import { StoryImport } from './StoryImport';

export function FacilitatorSetupPage({ teamId }: { teamId: string }) {
  const router = useRouter();
  const facKey = useFacilitatorKey(teamId);
  const { team, error: teamError } = useTeam(teamId);
  const roster = useRoster(teamId);
  const stories = useStories(teamId, facKey.key);
  const sprints = useSprints(teamId, facKey.key);
  const [threshold, setThreshold] = useState(2);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  if (teamError) {
    return (
      <CenteredMessage title="Team not found">
        <ErrorBanner message={teamError} className="w-full text-left" />
        <ButtonLink href="/">Create a team</ButtonLink>
      </CenteredMessage>
    );
  }

  if (facKey.ready && !facKey.key) {
    return (
      <CenteredMessage title="Facilitator key needed">
        <ErrorBanner message={facKey.error ?? 'This browser does not have the facilitator key for this team. Open your private facilitator link (the one with #key=) to continue.'} className="w-full text-left" />
        <ButtonLink href="/">Create a new team</ButtonLink>
      </CenteredMessage>
    );
  }

  async function exportCsv() {
    if (!facKey.key) return;
    try {
      saveBlob(await api.stories.exportCsv(teamId, facKey.key), 'sprint-raid-points.csv');
    } catch (err) {
      stories.setError(errorMessage(err, 'Export failed'));
    }
  }

  async function startRetro(sprintId: string) {
    if (!facKey.key) return;
    try {
      const { code } = await api.sessions.startRetro(teamId, facKey.key, sprintId);
      router.push(`/s/${code}/host`);
    } catch (err) {
      setStartError(errorMessage(err, 'Could not start the retro'));
    }
  }

  async function start() {
    if (!facKey.key) return;
    setStarting(true);
    setStartError(null);
    try {
      const { code } = await api.sessions.create(teamId, facKey.key, threshold);
      router.push(`/s/${code}/host`);
    } catch (err) {
      setStartError(errorMessage(err, 'Could not start the session'));
      setStarting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar>
        <BroadcastBug className="hidden sm:flex" segments={[{ value: team?.name ?? '...', tone: 'gold' }, { value: 'Facilitator' }]} />
      </TopBar>

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="1. Team">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <div className="flex flex-col gap-2">
                <span className="text-base text-gray-300">Team name</span>
                <p className="flex h-11 items-center truncate rounded border border-white/15 bg-ink-950/80 px-4 text-base text-white">{team?.name ?? 'Loading...'}</p>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-base text-gray-300">Scale</span>
                {/* Chosen when the team was created; the API has no update yet. */}
                <ScaleToggle value={team?.scaleId ?? 'fibonacci'} disabled />
              </div>
            </div>
          </Panel>
          <RosterEditor roster={roster} />
          <StoryImport stories={stories} onExport={exportCsv} />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <SessionSettings threshold={threshold} onThresholdChange={setThreshold} />
          <SprintsPanel teamId={teamId} sprints={sprints} stories={stories.stories ?? []} onStartRetro={startRetro} />
          {facKey.key && <FacilitatorLinkPanel teamId={teamId} facilitatorKey={facKey.key} />}
          <ExtensionPanel />
        </div>
      </main>

      <footer className="sticky bottom-0 border-t border-white/10 bg-ink-950/90 px-4 py-4 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <p className="text-base text-gray-400">Stories from CSV, or from Jira with the read-only extension</p>
          <div className="flex flex-wrap items-center gap-4">
            <ErrorBanner message={startError} onDismiss={() => setStartError(null)} />
            <Button size="lg" onClick={start} disabled={starting || !facKey.key}>
              {starting ? 'Starting...' : 'Start grooming session'}
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}
