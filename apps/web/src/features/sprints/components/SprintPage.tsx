'use client';

import { BroadcastBug } from '@/components/ui/BroadcastBug';
import { ButtonLink } from '@/components/ui/Button';
import { CenteredMessage } from '@/components/ui/CenteredMessage';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Panel } from '@/components/ui/Panel';
import { Pill } from '@/components/ui/Pill';
import { TopBar } from '@/components/ui/TopBar';
import { cx } from '@/lib/cx';
import { useFacilitatorKey } from '../../setup/hooks/use-facilitator-key';
import { useSprint } from '../hooks/use-sprint';
import { formatDay, HpBar } from './HpBar';

export function SprintPage({ teamId, sprintId }: { teamId: string; sprintId: string }) {
  const facKey = useFacilitatorKey(teamId);
  const sprint = useSprint(teamId, sprintId, facKey.key);
  const back = <ButtonLink href={`/t/${teamId}`} variant="outline" size="sm">Back to setup</ButtonLink>;

  if (facKey.ready && !facKey.key) {
    return (
      <CenteredMessage title="Facilitator key needed">
        <ErrorBanner message="Open your private facilitator link (the one with #key=) first." className="w-full text-left" />
      </CenteredMessage>
    );
  }
  if (!sprint.detail) {
    return (
      <CenteredMessage title={sprint.error ? 'Sprint not available' : 'Loading sprint...'}>
        <ErrorBanner message={sprint.error} className="w-full text-left" />
        {sprint.error && back}
      </CenteredMessage>
    );
  }

  const { summary, stories } = sprint.detail;
  const manual = summary.source === 'manual';

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar>
        <BroadcastBug className="hidden sm:flex" segments={[{ value: summary.name, tone: 'gold' }, { value: manual ? 'CSV sprint' : 'Jira sprint' }]} />
      </TopBar>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between gap-4">{back}</div>
        <Panel title={summary.name} aside={<Pill tone={manual ? 'muted' : 'blue'}>{manual ? 'CSV' : 'Jira'}</Pill>}>
          <p className="mb-4 text-base text-gray-400">
            {formatDay(summary.startsAt)} – {formatDay(summary.endsAt)} · {summary.doneCount}/{summary.storyCount} stories done
          </p>
          <HpBar done={summary.done} committed={summary.committed} />
          {!manual && (
            <p className="mt-4 text-base text-gray-400">Done follows Jira. To refresh, open the board and press Sync sprint status in the Sprint Raid panel.</p>
          )}
        </Panel>

        <Panel title="Stories">
          <ErrorBanner message={sprint.error} onDismiss={sprint.dismissError} className="mb-4" />
          <ul className="flex flex-col divide-y divide-white/10">
            {stories.map((s) => (
              <li key={s.storyId} className="flex items-center gap-3 py-3 text-base">
                {manual ? (
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 cursor-pointer accent-gold disabled:cursor-wait"
                    checked={s.done}
                    disabled={sprint.saving === s.storyId}
                    onChange={(e) => void sprint.setDone(s.storyId, e.target.checked)}
                    aria-label={`${s.key ?? s.title} done`}
                  />
                ) : (
                  <Pill tone={s.done ? 'mint' : 'muted'} className="w-16 justify-center">{s.done ? 'Done' : 'Open'}</Pill>
                )}
                {s.key && <span className="shrink-0 font-mono font-bold text-gold">{s.key}</span>}
                <span className={cx('min-w-0 flex-1 truncate', s.done ? 'text-gray-400' : 'text-gray-100')}>{s.title}</span>
                <span className="shrink-0 font-mono text-gray-300">{s.points ?? '–'} SP</span>
              </li>
            ))}
          </ul>
        </Panel>
      </main>
    </div>
  );
}
