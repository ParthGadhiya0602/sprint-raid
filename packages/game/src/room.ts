import { assignHunter } from './riskHunter';
import { isValidCard, pickOutliers, shouldShowdown, type Card, type Rng, type ScaleId } from './scale';

export type Phase = 'lobby' | 'voting' | 'revealed' | 'showdown' | 'agreed' | 'hunterGuess' | 'ended';
export interface StoryRef {
  id: string;
  key: string | null;
  title: string;
  description: string;
  source?: 'csv' | 'jira';
  /** Set once agreed (grooming or Jira pre-fill). */
  agreedPoints?: Card | null;
}
export interface Player { memberId: string; name: string; connected: boolean }
export interface Showdown { high: string; low: string; speaker: 'high' | 'low'; endsAt: number }

export interface RoomState {
  code: string;
  sessionId: string;
  scaleId: ScaleId;
  threshold: number;
  hunterEnabled: boolean;
  /** Facilitator is not a voter. */
  facilitatorSocketKey: string;
  players: Record<string, Player>;
  stories: StoryRef[];
  /** -1 before the first story. */
  storyIdx: number;
  round: number;
  showdownsUsed: number;
  votes: Record<string, Card>;
  firstVotes: Record<string, Card>;
  showdown: Showdown | null;
  agreedPoints: Card | null;
  parked: boolean;
  hunterId: string | null;
  riskRaised: string | null;
  riskWasReal: boolean | null;
  hunterGuesses: Record<string, string>;
  phase: Phase;
}

export type RoomEvent =
  | { type: 'join'; memberId: string; name: string }
  | { type: 'disconnect'; memberId: string }
  | { type: 'startStory'; storyIdx: number; rng: Rng }
  | { type: 'vote'; memberId: string; card: Card }
  | { type: 'clearVote'; memberId: string }
  | { type: 'reveal' }
  | { type: 'startShowdown'; now: number; rng: Rng }
  | { type: 'nextSpeaker'; now: number }
  | { type: 'endShowdown' }
  | { type: 'agree'; points: Card }
  | { type: 'park' }
  | { type: 'hunterRisk'; memberId: string; text: string }
  | { type: 'openHunterGuess' }
  | { type: 'hunterGuess'; memberId: string; guessId: string }
  | { type: 'endSession'; riskWasReal: boolean };

export class RoomError extends Error {}

export const SHOWDOWN_SECONDS = 30;
export const MAX_SHOWDOWNS = 2;
const MAX_RISK_LENGTH = 280;

export function createRoom(init: {
  code: string;
  sessionId: string;
  scaleId: ScaleId;
  threshold: number;
  facilitatorSocketKey: string;
  stories: StoryRef[];
  hunterEnabled?: boolean;
}): RoomState {
  return {
    ...init,
    hunterEnabled: init.hunterEnabled ?? true,
    players: {},
    storyIdx: -1,
    round: 0,
    showdownsUsed: 0,
    votes: {},
    firstVotes: {},
    showdown: null,
    agreedPoints: null,
    parked: false,
    hunterId: null,
    riskRaised: null,
    riskWasReal: null,
    hunterGuesses: {},
    phase: 'lobby',
  };
}

function expectPhase(s: RoomState, ...phases: Phase[]) {
  if (!phases.includes(s.phase)) throw new RoomError(`Not allowed while ${s.phase}`);
}

function expectPlayer(s: RoomState, memberId: string) {
  if (!s.players[memberId]) throw new RoomError('Unknown player');
}

function endOfShowdown(s: RoomState): RoomState {
  return { ...s, showdown: null, showdownsUsed: s.showdownsUsed + 1 };
}

/** Pure: returns a new state, never mutates. Throws RoomError on an illegal move. */
export function roomReducer(s: RoomState, e: RoomEvent): RoomState {
  switch (e.type) {
    case 'join': {
      const name = s.players[e.memberId]?.name ?? e.name;
      return { ...s, players: { ...s.players, [e.memberId]: { memberId: e.memberId, name, connected: true } } };
    }
    case 'disconnect': {
      const p = s.players[e.memberId];
      if (!p) return s;
      return { ...s, players: { ...s.players, [e.memberId]: { ...p, connected: false } } };
    }
    case 'startStory': {
      expectPhase(s, 'lobby', 'agreed');
      if (!Number.isInteger(e.storyIdx) || e.storyIdx < 0 || e.storyIdx >= s.stories.length) {
        throw new RoomError('No such story');
      }
      const connected = Object.values(s.players).filter((p) => p.connected).map((p) => p.memberId);
      // One hunter per session, picked when the first story starts.
      const hunterId = s.hunterId ?? (s.hunterEnabled ? assignHunter(connected, e.rng) : null);
      return {
        ...s,
        hunterId,
        storyIdx: e.storyIdx,
        round: 1,
        showdownsUsed: 0,
        votes: {},
        firstVotes: {},
        showdown: null,
        agreedPoints: null,
        parked: false,
        phase: 'voting',
      };
    }
    case 'vote': {
      expectPhase(s, 'voting');
      expectPlayer(s, e.memberId);
      if (!isValidCard(e.card, s.scaleId)) throw new RoomError('Invalid card');
      const votes = { ...s.votes, [e.memberId]: e.card };
      return { ...s, votes, firstVotes: s.round === 1 ? { ...s.firstVotes, [e.memberId]: e.card } : s.firstVotes };
    }
    case 'clearVote': {
      expectPhase(s, 'voting');
      const { [e.memberId]: _v, ...votes } = s.votes;
      const { [e.memberId]: _f, ...firstVotes } = s.firstVotes;
      return { ...s, votes, firstVotes: s.round === 1 ? firstVotes : s.firstVotes };
    }
    case 'reveal':
      expectPhase(s, 'voting');
      return { ...s, phase: 'revealed' };
    case 'startShowdown': {
      expectPhase(s, 'revealed');
      if (s.showdownsUsed >= MAX_SHOWDOWNS) throw new RoomError('Showdown limit reached - agree or park');
      const votes = Object.entries(s.votes).map(([memberId, card]) => ({ memberId, card }));
      if (!shouldShowdown(votes, s.scaleId, s.threshold)) throw new RoomError('Votes are close - no showdown');
      const outliers = pickOutliers(votes, s.scaleId, e.rng);
      if (!outliers) throw new RoomError('No outliers');
      return {
        ...s,
        phase: 'showdown',
        showdown: { ...outliers, speaker: 'high', endsAt: e.now + SHOWDOWN_SECONDS * 1000 },
      };
    }
    case 'nextSpeaker': {
      expectPhase(s, 'showdown');
      if (s.showdown!.speaker === 'high') {
        return { ...s, showdown: { ...s.showdown!, speaker: 'low', endsAt: e.now + SHOWDOWN_SECONDS * 1000 } };
      }
      return { ...endOfShowdown(s), phase: 'voting', round: s.round + 1, votes: {} };
    }
    case 'endShowdown':
      // Facilitator cuts the showdown short: back to the revealed votes.
      expectPhase(s, 'showdown');
      return { ...endOfShowdown(s), phase: 'revealed' };
    case 'agree':
      expectPhase(s, 'revealed');
      if (!isValidCard(e.points, s.scaleId)) throw new RoomError('Invalid points');
      return { ...s, phase: 'agreed', agreedPoints: e.points, parked: false };
    case 'park':
      expectPhase(s, 'revealed', 'voting');
      return { ...s, phase: 'agreed', agreedPoints: null, parked: true };
    case 'hunterRisk': {
      if (s.phase === 'ended') throw new RoomError('Session ended');
      if (e.memberId !== s.hunterId) throw new RoomError('Only the Risk Hunter can log a risk');
      const text = e.text.trim().slice(0, MAX_RISK_LENGTH);
      return { ...s, riskRaised: text || null };
    }
    case 'openHunterGuess':
      expectPhase(s, 'lobby', 'agreed');
      if (!s.hunterId) throw new RoomError('No Risk Hunter this session');
      return { ...s, phase: 'hunterGuess' };
    case 'hunterGuess':
      expectPhase(s, 'hunterGuess');
      expectPlayer(s, e.memberId);
      expectPlayer(s, e.guessId);
      if (e.guessId === e.memberId) throw new RoomError("You can't guess yourself");
      return { ...s, hunterGuesses: { ...s.hunterGuesses, [e.memberId]: e.guessId } };
    case 'endSession':
      expectPhase(s, 'hunterGuess', 'agreed', 'lobby');
      return { ...s, phase: 'ended', riskWasReal: s.hunterId ? e.riskWasReal : null };
  }
}
