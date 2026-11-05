'use client';

import type { RetroPhase } from '@sprint-raid/game';
import { useEffect, useMemo, type ComponentType } from 'react';
import { CenteredMessage } from '@/components/ui/CenteredMessage';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { TopBar } from '@/components/ui/TopBar';
import type { RoomJoin } from '@/lib/realtime/room-connection';
import { useRetro } from '@/lib/realtime/use-retro';
import { RetroHeader } from '../../shared/RetroHeader';
import { HindsightVoteView } from './HindsightVoteView';
import { RetroBoardView } from './RetroBoardView';
import { ShoutoutComposer } from './ShoutoutComposer';
import type { RetroPlayerProps } from './types';
import { WaitingView } from './WaitingView';

const PHASES: Record<RetroPhase, ComponentType<RetroPlayerProps>> = {
  lobby: WaitingView,
  boss: WaitingView,
  hindsight: HindsightVoteView,
  oracle: WaitingView,
  shoutouts: ShoutoutComposer,
  columns: RetroBoardView,
  dotVote: RetroBoardView,
  actions: WaitingView,
  ended: WaitingView,
};

/** A player in a retro room. The name picker lives in PlayerRoomPage and is shared with grooming. */
export function RetroPlayerPage({ code, memberId, onRejected }: { code: string; memberId: string; onRejected: (message: string) => void }) {
  const join = useMemo<RoomJoin>(() => ({ role: 'player', code, memberId }), [code, memberId]);
  const { retro, error, dismissError, connected, actions } = useRetro(join);

  // The server refused the join (e.g. name in use on another device): back to the picker.
  useEffect(() => {
    if (connected && error && !retro) onRejected(error);
  }, [connected, error, retro, onRejected]);

  if (!retro) {
    return (
      <>
        <TopBar />
        <CenteredMessage title="Entering the retro…">
          <ErrorBanner message={error} className="w-full text-left" />
        </CenteredMessage>
      </>
    );
  }

  const PhaseView = PHASES[retro.phase];
  return (
    <div className="flex min-h-screen flex-col">
      <RetroHeader retro={retro} connected={connected} />
      {error && (
        <div className="px-4 pt-4 sm:px-6">
          <ErrorBanner message={error} onDismiss={dismissError} className="mx-auto max-w-7xl" />
        </div>
      )}
      <PhaseView key={`${retro.phase}-${retro.storyIdx}`} retro={retro} me={memberId} actions={actions} />
    </div>
  );
}
