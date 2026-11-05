'use client';

import type { Phase } from '@sprint-raid/game';
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { CenteredMessage } from '@/components/ui/CenteredMessage';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { TopBar } from '@/components/ui/TopBar';
import { RetroHostPage } from '@/features/retro/host/components/RetroHostPage';
import { useFacilitatorKey } from '@/features/setup/hooks/use-facilitator-key';
import { api, type SessionInfo } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import type { RoomJoin } from '@/lib/realtime/room-connection';
import { useRoom } from '@/lib/realtime/use-room';
import { HostAgreed } from './HostAgreed';
import { HostEnded } from './HostEnded';
import { HostHeader } from './HostHeader';
import { HostHunterGuess } from './HostHunterGuess';
import { HostLobby } from './HostLobby';
import { HostRevealed } from './HostRevealed';
import { HostShowdown } from './HostShowdown';
import { HostVoting } from './HostVoting';
import type { HostPhaseProps } from './types';

const PHASES: Record<Phase, ComponentType<HostPhaseProps>> = {
  lobby: HostLobby,
  voting: HostVoting,
  revealed: HostRevealed,
  showdown: HostShowdown,
  agreed: HostAgreed,
  hunterGuess: HostHunterGuess,
  ended: HostEnded,
};

function Blocked({ title, message, teamId }: { title: string; message: string | null; teamId?: string }) {
  return (
    <>
      <TopBar />
      <CenteredMessage title={title}>
        <ErrorBanner message={message} className="w-full text-left" />
        {teamId && <ButtonLink href={`/t/${teamId}`}>Back to setup</ButtonLink>}
      </CenteredMessage>
    </>
  );
}

/** The shared big screen plus facilitator controls. */
export function HostRoomPage({ code }: { code: string }) {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [joinUrl, setJoinUrl] = useState('/join');
  const facKey = useFacilitatorKey(session?.teamId ?? null);

  useEffect(() => setJoinUrl(`${window.location.origin}/join`), []);

  useEffect(() => {
    let live = true;
    api.sessions
      .get(code)
      .then((s) => live && setSession(s))
      .catch((err: unknown) => live && setSessionError(errorMessage(err, 'Could not find that room')));
    return () => {
      live = false;
    };
  }, [code]);

  const join = useMemo<RoomJoin | null>(
    () => (session && !session.ended && session.kind === 'grooming' && facKey.key ? { role: 'facilitator', code, teamId: session.teamId, key: facKey.key } : null),
    [session, facKey.key, code],
  );
  const { room, error, dismissError, connected, actions } = useRoom(join);

  if (sessionError) return <Blocked title="Room not found" message={sessionError} />;
  if (session?.ended && !room) return <Blocked title="Session complete" message={null} teamId={session.teamId} />;
  if (session && facKey.ready && !facKey.key) {
    return (
      <Blocked
        title="Facilitator key needed"
        message={facKey.error ?? 'This browser does not have the facilitator key for this team. Open the facilitator link from setup.'}
        teamId={session.teamId}
      />
    );
  }
  if (session?.kind === 'retro' && !session.ended && facKey.key) return <RetroHostPage code={code} session={session} facilitatorKey={facKey.key} />;
  // Rejected before any room state: wrong key (connection errors keep retrying below).
  if (!room && error && connected) return <Blocked title="Can't open the host screen" message={error} teamId={session?.teamId} />;
  if (!room) {
    return (
      <>
        <TopBar />
        <CenteredMessage title="Opening the arena…">
          <ErrorBanner message={error} className="w-full text-left" />
        </CenteredMessage>
      </>
    );
  }

  const PhaseView = PHASES[room.phase];
  return (
    <div className="flex min-h-screen flex-col">
      <HostHeader room={room} joinUrl={joinUrl} connected={connected} />
      {error && (
        <div className="px-6 pt-4 2xl:px-10">
          <ErrorBanner message={error} onDismiss={dismissError} />
        </div>
      )}
      {/* Keyed so per-story local state (e.g. the agreed points picker) resets each story and round. */}
      <PhaseView key={`${room.phase}-${room.storyIdx}-${room.round}`} room={room} actions={actions} joinUrl={joinUrl} />
    </div>
  );
}
