import type { LeaderRow } from './oracle';
import type { Player } from './room';
import {
  dotCounts,
  DOTS_PER_PLAYER,
  type ActionItem,
  type BossResult,
  type PrevAction,
  type RetroColumn,
  type RetroPhase,
  type RetroState,
  type Shoutout,
  type ToldYouSo,
} from './retro';
import type { Card, ScaleId } from './scale';

export interface PublicRetroStory { id: string; key: string | null; title: string; agreedPoints: Card | null; groomed: boolean }
export interface PublicRetroCard {
  id: string;
  column: RetroColumn;
  text: string;
  /** Null for anonymous cards: the author never leaves the server. */
  authorId: string | null;
  anonymous: boolean;
  mine: boolean;
}

export interface PublicRetroView {
  kind: 'retro';
  code: string;
  scaleId: ScaleId;
  phase: RetroPhase;
  players: Player[];
  boss: BossResult;
  stories: PublicRetroStory[];
  storyIdx: number;
  /** Who voted on the current story; values only after the reveal. */
  votedIds: string[];
  hindsightVotes: Record<string, Card> | null;
  hindsightRevealed: boolean;
  myVote: Card | null;
  hindsight: Record<string, Card | null>;
  leaderboard: LeaderRow[] | null;
  toldYouSo: ToldYouSo[];
  shoutouts: Shoutout[];
  cards: PublicRetroCard[];
  myDots: string[];
  dotsLeft: number;
  /** Only from the actions phase on, so nobody follows the crowd while voting. */
  dotCounts: Record<string, number> | null;
  actions: ActionItem[];
  prevActions: PrevAction[];
  isFacilitator: boolean;
}

const COUNTS_VISIBLE: RetroPhase[] = ['actions', 'ended'];

/** Per-viewer projection of a retro. This is the only retro shape that leaves the server. */
export function retroPublicView(s: RetroState, viewer: { memberId: string | null; isFacilitator: boolean }): PublicRetroView {
  const me = viewer.memberId;
  const myDots = me ? (s.dotVotes[me] ?? []) : [];
  return {
    kind: 'retro',
    code: s.code,
    scaleId: s.scaleId,
    phase: s.phase,
    players: Object.values(s.players),
    boss: s.boss,
    stories: s.stories.map((st) => ({ id: st.id, key: st.key, title: st.title, agreedPoints: st.agreedPoints, groomed: st.firstVotes !== null })),
    storyIdx: s.storyIdx,
    votedIds: Object.keys(s.hindsightVotes),
    hindsightVotes: s.hindsightRevealed ? s.hindsightVotes : null,
    hindsightRevealed: s.hindsightRevealed,
    myVote: me ? (s.hindsightVotes[me] ?? null) : null,
    hindsight: s.hindsight,
    leaderboard: s.leaderboard,
    toldYouSo: s.toldYouSo,
    shoutouts: s.shoutouts,
    cards: s.cards.map((c) => ({
      id: c.id,
      column: c.column,
      text: c.text,
      authorId: c.anonymous ? null : c.authorId,
      anonymous: c.anonymous,
      mine: me !== null && c.authorId === me,
    })),
    myDots,
    dotsLeft: DOTS_PER_PLAYER - myDots.length,
    dotCounts: COUNTS_VISIBLE.includes(s.phase) ? dotCounts(s) : null,
    actions: s.actions,
    prevActions: s.prevActions,
    isFacilitator: viewer.isFacilitator,
  };
}
