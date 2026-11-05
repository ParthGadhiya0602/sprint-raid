'use client';

import type { Phase } from '@sprint-raid/game';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { CenteredMessage } from '@/components/ui/CenteredMessage';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { TopBar } from '@/components/ui/TopBar';
import { RosterPicker } from '@/features/join/components/RosterPicker';
import { RetroPlayerPage } from '@/features/retro/player/components/RetroPlayerPage';
import { useRoster } from '@/features/setup/hooks/use-roster';
import { api, type RosterMember, type SessionInfo } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import type { RoomJoin } from '@/lib/realtime/room-connection';
import { useRoom } from '@/lib/realtime/use-room';
import { memberStore } from '@/lib/storage/member-store';
import { AgreedView } from './AgreedView';
import { EndedView } from './EndedView';
import { HunterBanner } from './HunterBanner';
import { HunterGuessView } from './HunterGuessView';
import { LobbyView } from './LobbyView';
import { PlayerHeader } from './PlayerHeader';
import { RevealedView } from './RevealedView';
import { ShowdownView } from './ShowdownView';
import type { PlayerPhaseProps } from './types';
import { VotingView } from './VotingView';

const PHASES: Record<Phase, ComponentType<PlayerPhaseProps>> = {
  lobby: LobbyView,
  voting: VotingView,
  revealed: RevealedView,
  showdown: ShowdownView,
  agreed: AgreedView,
  hunterGuess: HunterGuessView,
  ended: EndedView,
};

export function PlayerRoomPage({ code }: { code: string }) {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const roster = useRoster(session?.teamId ?? null);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [autoJoinChecked, setAutoJoinChecked] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);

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

  // Returning device: auto-join if the remembered member is still on the roster.
  useEffect(() => {
    if (!session || !roster.members || autoJoinChecked) return;
    const saved = memberStore.get(session.teamId);
    if (saved && roster.members.some((m) => m.id === saved)) setMemberId(saved);
    setAutoJoinChecked(true);
  }, [session, roster.members, autoJoinChecked]);

  const join = useMemo<RoomJoin | null>(
    () => (memberId && session && !session.ended && session.kind === 'grooming' ? { role: 'player', code, memberId } : null),
    [memberId, session, code],
  );
  const { room, error, dismissError, connected, actions } = useRoom(join);

  // The server rejected the join (e.g. name in use on another device): back to the picker with its message.
  useEffect(() => {
    if (memberId && connected && error && !room) {
      setPickerError(error);
      setMemberId(null);
    }
  }, [memberId, connected, error, room]);

  const rejected = useCallback((message: string) => {
    setPickerError(message);
    setMemberId(null);
  }, []);

  function enter(member: RosterMember) {
    if (!session) return;
    memberStore.set(session.teamId, member.id);
    setPickerError(null);
    setMemberId(member.id);
  }

  function switchName() {
    if (session) memberStore.clear(session.teamId);
    setMemberId(null);
  }

  if (sessionError) {
    return (
      <>
        <TopBar />
        <CenteredMessage title="Room not found">
          <ErrorBanner message={sessionError} className="w-full text-left" />
          <ButtonLink href="/join">Enter a different code</ButtonLink>
        </CenteredMessage>
      </>
    );
  }

  if (session?.ended) {
    return (
      <>
        <TopBar />
        <CenteredMessage title="Session over">
          <p className="text-lg text-gray-400">Room {code} has finished.</p>
          <ButtonLink href="/join">Join another room</ButtonLink>
        </CenteredMessage>
      </>
    );
  }

  if (!memberId) {
    return (
      <div className="flex min-h-screen flex-col">
        <TopBar>
          <span className="rounded border border-white/10 bg-ink-900 px-3 py-1.5 font-mono text-base font-bold whitespace-nowrap text-white">
            <span className="font-display font-normal text-gray-400">ROOM </span>
            {code}
          </span>
        </TopBar>
        {roster.members && autoJoinChecked ? (
          <RosterPicker
            members={roster.members}
            adding={roster.adding}
            error={pickerError ?? roster.error}
            onDismissError={() => {
              setPickerError(null);
              roster.dismissError();
            }}
            onAdd={roster.add}
            onEnter={enter}
          />
        ) : (
          <CenteredMessage title="Finding the arena…">
            <ErrorBanner message={roster.error} className="w-full text-left" />
          </CenteredMessage>
        )}
        <footer className="mt-auto flex justify-end border-t border-white/10 px-6 py-4">
          <Link href="/join" className="text-sm text-gray-400 hover:text-gold">
            Wrong room? Enter a different code ›
          </Link>
        </footer>
      </div>
    );
  }

  if (session?.kind === 'retro') return <RetroPlayerPage code={code} memberId={memberId} onRejected={rejected} />;

  if (!room) {
    return (
      <>
        <TopBar />
        <CenteredMessage title="Entering the ring…">
          <ErrorBanner message={error} className="w-full text-left" />
        </CenteredMessage>
      </>
    );
  }

  const PhaseView = PHASES[room.phase];
  return (
    <div className="flex min-h-screen flex-col">
      <PlayerHeader room={room} me={memberId} connected={connected} onSwitchName={switchName} />
      {room.youAreHunter && room.phase !== 'ended' && <HunterBanner code={code} riskRaised={room.riskRaised} onSaveRisk={actions.raiseRisk} />}
      {error && (
        <div className="px-4 pt-4 sm:px-6">
          <ErrorBanner message={error} onDismiss={dismissError} className="mx-auto max-w-7xl" />
        </div>
      )}
      <PhaseView room={room} me={memberId} actions={actions} />
    </div>
  );
}
