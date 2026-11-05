'use client';

import type { RetroPhase } from '@sprint-raid/game';
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CenteredMessage } from '@/components/ui/CenteredMessage';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { TopBar } from '@/components/ui/TopBar';
import { FacilitatorControls } from '@/features/host/components/FacilitatorControls';
import type { SessionInfo } from '@/lib/api';
import type { RoomJoin } from '@/lib/realtime/room-connection';
import { useRetro } from '@/lib/realtime/use-retro';
import { BossResultCard } from '../../shared/BossResultCard';
import { NEXT_LABEL } from '../../shared/retro-meta';
import { RetroHeader } from '../../shared/RetroHeader';
import { ActionsPanel } from './ActionsPanel';
import { ColumnsBoard } from './ColumnsBoard';
import { HostHindsight } from './HostHindsight';
import { OracleLeaderboard } from './OracleLeaderboard';
import { PrevActionsReview } from './PrevActionsReview';
import { ShoutoutWall } from './ShoutoutWall';
import type { RetroHostProps } from './types';

const BossPhase = ({ retro }: RetroHostProps) => (
  <main className="flex flex-1 items-center justify-center px-6 py-10">
    <BossResultCard boss={retro.boss} />
  </main>
);

const ColumnsPhase = (props: RetroHostProps) => (
  <main className="flex-1 px-6 py-6 2xl:px-10">
    <ColumnsBoard {...props} />
  </main>
);

const EndedPhase = ({ retro, teamId }: RetroHostProps & { teamId: string }) => (
  <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-10 text-center">
    <p className="font-display text-6xl font-bold uppercase text-white">Retro complete</p>
    <p className="text-xl text-gray-300">{retro.actions.length} action items carried into the next retro.</p>
    <ButtonLink href={`/t/${teamId}`} size="lg">Back to setup</ButtonLink>
  </main>
);

const PHASES: Record<Exclude<RetroPhase, 'ended'>, ComponentType<RetroHostProps>> = {
  lobby: PrevActionsReview,
  boss: BossPhase,
  hindsight: HostHindsight,
  oracle: OracleLeaderboard,
  shoutouts: ShoutoutWall,
  columns: ColumnsPhase,
  dotVote: ColumnsPhase,
  actions: ActionsPanel,
};

/** The retro big screen with facilitator controls. */
export function RetroHostPage({ code, session, facilitatorKey }: { code: string; session: SessionInfo; facilitatorKey: string }) {
  const [joinUrl, setJoinUrl] = useState('/join');
  useEffect(() => setJoinUrl(`${window.location.origin}/join`), []);
  const join = useMemo<RoomJoin>(() => ({ role: 'facilitator', code, teamId: session.teamId, key: facilitatorKey }), [code, session.teamId, facilitatorKey]);
  const { retro, error, dismissError, connected, actions } = useRetro(join);

  if (!retro) {
    return (
      <>
        <TopBar />
        <CenteredMessage title={error && connected ? "Can't open the retro" : 'Opening the retro…'}>
          <ErrorBanner message={error} className="w-full text-left" />
          {error && connected && <ButtonLink href={`/t/${session.teamId}`}>Back to setup</ButtonLink>}
        </CenteredMessage>
      </>
    );
  }

  const hindsightOpen = retro.phase === 'hindsight' && retro.storyIdx < retro.stories.length;
  return (
    <div className="flex min-h-screen flex-col">
      <RetroHeader retro={retro} connected={connected} extra={{ label: 'Join at', value: joinUrl.replace(/^https?:\/\//, '') }} />
      {error && (
        <div className="px-6 pt-4 2xl:px-10">
          <ErrorBanner message={error} onDismiss={dismissError} />
        </div>
      )}
      {retro.phase === 'ended' ? (
        <EndedPhase retro={retro} actions={actions} teamId={session.teamId} />
      ) : (
        (() => {
          const PhaseView = PHASES[retro.phase];
          return <PhaseView key={`${retro.phase}-${retro.storyIdx}`} retro={retro} actions={actions} />;
        })()
      )}
      {retro.phase !== 'ended' && !hindsightOpen && (
        <FacilitatorControls status={`${retro.players.filter((p) => p.connected).length} in the room`}>
          <Button size="lg" onClick={() => actions.act({ type: 'next', from: retro.phase })}>{NEXT_LABEL[retro.phase]}</Button>
        </FacilitatorControls>
      )}
    </div>
  );
}
