import { scoreRiskHunter } from './riskHunter';
import type { Phase, Player, RoomState, Showdown, StoryRef } from './room';
import type { Card, ScaleId } from './scale';

export interface PublicRoomView {
  code: string;
  scaleId: ScaleId;
  threshold: number;
  phase: Phase;
  players: Player[];
  stories: StoryRef[];
  storyIdx: number;
  round: number;
  showdownsUsed: number;
  showdown: Showdown | null;
  agreedPoints: Card | null;
  parked: boolean;
  /** Who has voted this round — never the values before the reveal. */
  votedIds: string[];
  /** Vote values, only once revealed. */
  votes: Record<string, Card> | null;
  firstVotes: Record<string, Card> | null;
  myVote: Card | null;
  isFacilitator: boolean;
  youAreHunter: boolean;
  /** The hunter's own risk note, or everyone's after the session ends. */
  riskRaised: string | null;
  guessedIds: string[];
  myGuess: string | null;
  hunterEnabled: boolean;
  /** Only after the session ends. */
  hunterReveal: {
    hunterId: string;
    riskRaised: string | null;
    riskWasReal: boolean;
    guesses: Record<string, string>;
    points: Record<string, number>;
  } | null;
}

const REVEALED: Phase[] = ['revealed', 'showdown', 'agreed', 'ended'];

/** Per-viewer projection of the room. This is the only shape that leaves the server. */
export function publicView(s: RoomState, viewer: { memberId: string | null; isFacilitator: boolean }): PublicRoomView {
  const revealed = REVEALED.includes(s.phase);
  const youAreHunter = viewer.memberId !== null && viewer.memberId === s.hunterId;
  const ended = s.phase === 'ended';
  return {
    code: s.code,
    scaleId: s.scaleId,
    threshold: s.threshold,
    phase: s.phase,
    players: Object.values(s.players),
    stories: s.stories,
    storyIdx: s.storyIdx,
    round: s.round,
    showdownsUsed: s.showdownsUsed,
    showdown: s.showdown,
    agreedPoints: s.agreedPoints,
    parked: s.parked,
    votedIds: Object.keys(s.votes),
    votes: revealed ? s.votes : null,
    firstVotes: revealed ? s.firstVotes : null,
    myVote: viewer.memberId ? (s.votes[viewer.memberId] ?? null) : null,
    isFacilitator: viewer.isFacilitator,
    youAreHunter,
    riskRaised: youAreHunter || ended ? s.riskRaised : null,
    guessedIds: Object.keys(s.hunterGuesses),
    myGuess: viewer.memberId ? (s.hunterGuesses[viewer.memberId] ?? null) : null,
    hunterEnabled: s.hunterEnabled,
    hunterReveal:
      ended && s.hunterId
        ? {
            hunterId: s.hunterId,
            riskRaised: s.riskRaised,
            riskWasReal: s.riskWasReal ?? false,
            guesses: s.hunterGuesses,
            points: scoreRiskHunter({ hunterId: s.hunterId, guesses: s.hunterGuesses, riskWasReal: s.riskWasReal ?? false }),
          }
        : null,
  };
}
