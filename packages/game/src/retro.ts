import type { LeaderRow } from './oracle';
import { RoomError, type Player } from './room';
import { isValidCard, numericIndex, type Card, type ScaleId } from './scale';

export const RETRO_PHASES = ['lobby', 'boss', 'hindsight', 'oracle', 'shoutouts', 'columns', 'dotVote', 'actions', 'ended'] as const;
export type RetroPhase = (typeof RETRO_PHASES)[number];
export type RetroColumn = 'well' | 'notWell' | 'try';

export const DOTS_PER_PLAYER = 3;
export const MAX_TEXT = 280;
export const MAX_SHOUTOUTS_PER_PLAYER = 10;
export const MAX_CARDS_PER_PLAYER = 15;
export const MAX_ACTIONS = 20;

export interface RetroStory {
  id: string;
  key: string | null;
  title: string;
  agreedPoints: Card | null;
  /** First grooming votes, or null when the story was never groomed in Sprint Raid. Server-only. */
  firstVotes: Record<string, Card> | null;
  showdowns: number;
}
export interface RetroCard { id: string; column: RetroColumn; text: string; authorId: string; anonymous: boolean }
export interface Shoutout { id: string; fromId: string; toId: string; text: string }
export interface ActionItem { id: string; text: string; ownerId: string | null; cardId: string | null }
export interface PrevAction { id: string; text: string; ownerName: string | null; done: boolean | null }
export interface ToldYouSo { storyKey: string | null; storyTitle: string; memberId: string; firstVote: Card; hindsight: Card }
export interface BossResult { sprintName: string; committed: number; done: number; defeated: boolean }

export interface RetroState {
  code: string;
  sessionId: string;
  sprintId: string;
  scaleId: ScaleId;
  /** The team id; the facilitator proves the team's key. */
  facilitatorSocketKey: string;
  players: Record<string, Player>;
  boss: BossResult;
  stories: RetroStory[];
  storyIdx: number;
  hindsightVotes: Record<string, Card>;
  hindsightRevealed: boolean;
  /** storyId -> confirmed value, or null when skipped. */
  hindsight: Record<string, Card | null>;
  leaderboard: LeaderRow[] | null;
  toldYouSo: ToldYouSo[];
  shoutouts: Shoutout[];
  cards: RetroCard[];
  dotVotes: Record<string, string[]>;
  actions: ActionItem[];
  prevActions: PrevAction[];
  phase: RetroPhase;
}

export type RetroEvent =
  | { type: 'join'; memberId: string; name: string }
  | { type: 'disconnect'; memberId: string }
  | { type: 'next'; leaderboard?: LeaderRow[]; toldYouSo?: ToldYouSo[] }
  | { type: 'prevActionDone'; actionId: string; done: boolean }
  | { type: 'hindsightVote'; memberId: string; card: Card }
  | { type: 'hindsightReveal' }
  | { type: 'hindsightConfirm'; value: Card | null }
  | { type: 'shoutout'; id: string; fromId: string; toId: string; text: string }
  | { type: 'addCard'; id: string; memberId: string; column: RetroColumn; text: string; anonymous: boolean }
  | { type: 'deleteCard'; memberId: string; cardId: string }
  | { type: 'dotVote'; memberId: string; cardId: string }
  | { type: 'dotUnvote'; memberId: string; cardId: string }
  | { type: 'addAction'; id: string; text: string; ownerId: string | null; cardId: string | null }
  | { type: 'removeAction'; actionId: string };

export function createRetro(init: {
  code: string;
  sessionId: string;
  sprintId: string;
  scaleId: ScaleId;
  facilitatorSocketKey: string;
  boss: BossResult;
  stories: RetroStory[];
  prevActions: PrevAction[];
}): RetroState {
  return {
    ...init,
    players: {},
    storyIdx: 0,
    hindsightVotes: {},
    hindsightRevealed: false,
    hindsight: {},
    leaderboard: null,
    toldYouSo: [],
    shoutouts: [],
    cards: [],
    dotVotes: {},
    actions: [],
    phase: 'lobby',
  };
}

function expectPhase(s: RetroState, ...phases: RetroPhase[]) {
  if (!phases.includes(s.phase)) throw new RoomError(`Not allowed while ${s.phase}`);
}

function expectPlayer(s: RetroState, memberId: string) {
  if (!s.players[memberId]) throw new RoomError('Unknown player');
}

function cleanText(text: string, what: string): string {
  const t = String(text ?? '').trim();
  if (!t) throw new RoomError(`${what} is empty`);
  if (t.length > MAX_TEXT) throw new RoomError(`${what}: max ${MAX_TEXT} characters`);
  return t;
}

/** True once every story has a confirmed value or was skipped. */
export function hindsightComplete(s: RetroState): boolean {
  return s.stories.every((st) => st.id in s.hindsight);
}

/** Pure: returns a new state, never mutates. Throws RoomError on an illegal move. */
export function retroReducer(s: RetroState, e: RetroEvent): RetroState {
  switch (e.type) {
    case 'join': {
      const name = s.players[e.memberId]?.name ?? e.name;
      return { ...s, players: { ...s.players, [e.memberId]: { memberId: e.memberId, name, connected: true } } };
    }
    case 'disconnect': {
      const p = s.players[e.memberId];
      return p ? { ...s, players: { ...s.players, [e.memberId]: { ...p, connected: false } } } : s;
    }
    case 'next': {
      if (s.phase === 'ended') throw new RoomError('Retro has ended');
      const next = RETRO_PHASES[RETRO_PHASES.indexOf(s.phase) + 1];
      if (s.phase === 'hindsight') {
        if (!hindsightComplete(s)) throw new RoomError('Confirm or skip every story first');
        if (!e.leaderboard) throw new RoomError('Leaderboard missing');
        return { ...s, phase: next, leaderboard: e.leaderboard, toldYouSo: e.toldYouSo ?? [] };
      }
      if (next === 'hindsight') return { ...s, phase: next, storyIdx: 0, hindsightVotes: {}, hindsightRevealed: false };
      return { ...s, phase: next };
    }
    case 'prevActionDone': {
      expectPhase(s, 'lobby');
      if (!s.prevActions.some((a) => a.id === e.actionId)) throw new RoomError('Unknown action');
      return { ...s, prevActions: s.prevActions.map((a) => (a.id === e.actionId ? { ...a, done: e.done } : a)) };
    }
    case 'hindsightVote': {
      expectPhase(s, 'hindsight');
      expectPlayer(s, e.memberId);
      if (s.storyIdx >= s.stories.length) throw new RoomError('No story to vote on');
      if (s.hindsightRevealed) throw new RoomError('Votes are already revealed');
      if (!isValidCard(e.card, s.scaleId)) throw new RoomError('Invalid card');
      return { ...s, hindsightVotes: { ...s.hindsightVotes, [e.memberId]: e.card } };
    }
    case 'hindsightReveal':
      expectPhase(s, 'hindsight');
      if (s.storyIdx >= s.stories.length) throw new RoomError('No story to reveal');
      return { ...s, hindsightRevealed: true };
    case 'hindsightConfirm': {
      expectPhase(s, 'hindsight');
      const story = s.stories[s.storyIdx];
      if (!story) throw new RoomError('No story to confirm');
      if (e.value !== null) {
        if (!s.hindsightRevealed) throw new RoomError('Reveal the votes first');
        if (!isValidCard(e.value, s.scaleId) || numericIndex(e.value, s.scaleId) === null) throw new RoomError('Pick a numeric value');
      }
      return {
        ...s,
        hindsight: { ...s.hindsight, [story.id]: e.value },
        storyIdx: s.storyIdx + 1,
        hindsightVotes: {},
        hindsightRevealed: false,
      };
    }
    case 'shoutout': {
      expectPhase(s, 'shoutouts');
      expectPlayer(s, e.fromId);
      expectPlayer(s, e.toId);
      if (e.fromId === e.toId) throw new RoomError("You can't shout out yourself");
      if (s.shoutouts.filter((x) => x.fromId === e.fromId).length >= MAX_SHOUTOUTS_PER_PLAYER) {
        throw new RoomError(`Max ${MAX_SHOUTOUTS_PER_PLAYER} shout-outs each`);
      }
      const text = cleanText(e.text, 'Shout-out');
      return { ...s, shoutouts: [...s.shoutouts, { id: e.id, fromId: e.fromId, toId: e.toId, text }] };
    }
    case 'addCard': {
      expectPhase(s, 'columns');
      expectPlayer(s, e.memberId);
      if (!['well', 'notWell', 'try'].includes(e.column)) throw new RoomError('Unknown column');
      if (s.cards.filter((c) => c.authorId === e.memberId).length >= MAX_CARDS_PER_PLAYER) {
        throw new RoomError(`Max ${MAX_CARDS_PER_PLAYER} cards each`);
      }
      const text = cleanText(e.text, 'Card');
      return { ...s, cards: [...s.cards, { id: e.id, column: e.column, text, authorId: e.memberId, anonymous: !!e.anonymous }] };
    }
    case 'deleteCard': {
      expectPhase(s, 'columns');
      const card = s.cards.find((c) => c.id === e.cardId);
      if (!card) throw new RoomError('Unknown card');
      if (card.authorId !== e.memberId) throw new RoomError('You can only delete your own cards');
      return { ...s, cards: s.cards.filter((c) => c.id !== e.cardId) };
    }
    case 'dotVote': {
      expectPhase(s, 'dotVote');
      expectPlayer(s, e.memberId);
      if (!s.cards.some((c) => c.id === e.cardId)) throw new RoomError('Unknown card');
      const mine = s.dotVotes[e.memberId] ?? [];
      if (mine.includes(e.cardId)) throw new RoomError('You already voted for this card');
      if (mine.length >= DOTS_PER_PLAYER) throw new RoomError(`You have ${DOTS_PER_PLAYER} votes - remove one first`);
      return { ...s, dotVotes: { ...s.dotVotes, [e.memberId]: [...mine, e.cardId] } };
    }
    case 'dotUnvote': {
      expectPhase(s, 'dotVote');
      const mine = s.dotVotes[e.memberId] ?? [];
      return { ...s, dotVotes: { ...s.dotVotes, [e.memberId]: mine.filter((id) => id !== e.cardId) } };
    }
    case 'addAction': {
      expectPhase(s, 'actions');
      if (s.actions.length >= MAX_ACTIONS) throw new RoomError(`Max ${MAX_ACTIONS} actions`);
      if (e.ownerId !== null) expectPlayer(s, e.ownerId);
      if (e.cardId !== null && !s.cards.some((c) => c.id === e.cardId)) throw new RoomError('Unknown card');
      const text = cleanText(e.text, 'Action');
      return { ...s, actions: [...s.actions, { id: e.id, text, ownerId: e.ownerId, cardId: e.cardId }] };
    }
    case 'removeAction':
      expectPhase(s, 'actions');
      if (!s.actions.some((a) => a.id === e.actionId)) throw new RoomError('Unknown action');
      return { ...s, actions: s.actions.filter((a) => a.id !== e.actionId) };
  }
}

/** Dot votes per card. */
export function dotCounts(s: RetroState): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const ids of Object.values(s.dotVotes)) for (const id of ids) counts[id] = (counts[id] ?? 0) + 1;
  return counts;
}
