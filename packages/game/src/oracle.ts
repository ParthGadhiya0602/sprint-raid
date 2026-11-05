import { numericIndex, type Card, type ScaleId } from './scale';

export const ORACLE_EXACT = 3;
export const ORACLE_NEAR = 1;

/** First grooming vote vs the hindsight value: 3 exact, 1 one card away, else 0. Non-numeric scores 0. */
export function scoreOracle(firstVote: Card, hindsight: Card, scaleId: ScaleId): 0 | 1 | 3 {
  const a = numericIndex(firstVote, scaleId);
  const b = numericIndex(hindsight, scaleId);
  if (a === null || b === null) return 0;
  const gap = Math.abs(a - b);
  return gap === 0 ? ORACLE_EXACT : gap === 1 ? ORACLE_NEAR : 0;
}

/** Oracle points and exact hits per member over many stories. */
export function tallyOracle(
  stories: { firstVotes: Record<string, Card> | null; hindsight: Card | null }[],
  scaleId: ScaleId,
): Record<string, { points: number; exactHits: number }> {
  const out: Record<string, { points: number; exactHits: number }> = {};
  for (const s of stories) {
    if (!s.firstVotes || s.hindsight === null) continue;
    for (const [memberId, vote] of Object.entries(s.firstVotes)) {
      const pts = scoreOracle(vote, s.hindsight, scaleId);
      const row = (out[memberId] ??= { points: 0, exactHits: 0 });
      row.points += pts;
      if (pts === ORACLE_EXACT) row.exactHits++;
    }
  }
  return out;
}

/**
 * "Told you so": after a showdown the room agreed on something else, and hindsight proved an outlier
 * (highest or lowest numeric first vote) right.
 */
export function findToldYouSo(input: {
  firstVotes: Record<string, Card>;
  agreed: Card | null;
  hindsight: Card;
  showdowns: number;
  scaleId: ScaleId;
}): { memberId: string; firstVote: Card }[] {
  const { firstVotes, agreed, hindsight, showdowns, scaleId } = input;
  if (showdowns <= 0 || agreed === hindsight || numericIndex(hindsight, scaleId) === null) return [];
  const nums = Object.entries(firstVotes).flatMap(([memberId, card]) => {
    const idx = numericIndex(card, scaleId);
    return idx === null ? [] : [{ memberId, card, idx }];
  });
  if (nums.length < 2) return [];
  const hi = Math.max(...nums.map((n) => n.idx));
  const lo = Math.min(...nums.map((n) => n.idx));
  if (hi === lo) return [];
  return nums
    .filter((n) => (n.idx === hi || n.idx === lo) && n.card === hindsight)
    .map((n) => ({ memberId: n.memberId, firstVote: n.card }));
}

export interface LeaderRow {
  memberId: string;
  name: string;
  oracle: number;
  hunter: number;
  total: number;
  exactHits: number;
  streak: number;
}

/** Members with any points or a streak, sorted by total, then exact hits, then name. */
export function buildLeaderboard(input: {
  names: Record<string, string>;
  oracle: Record<string, { points: number; exactHits: number }>;
  hunter: Record<string, number>;
  streaks: Record<string, number>;
}): LeaderRow[] {
  const { names, oracle, hunter, streaks } = input;
  return Object.entries(names)
    .map(([memberId, name]) => {
      const o = oracle[memberId] ?? { points: 0, exactHits: 0 };
      const h = hunter[memberId] ?? 0;
      return { memberId, name, oracle: o.points, hunter: h, total: o.points + h, exactHits: o.exactHits, streak: streaks[memberId] ?? 0 };
    })
    .filter((r) => r.total > 0 || r.streak > 0)
    .sort((a, b) => b.total - a.total || b.exactHits - a.exactHits || a.name.localeCompare(b.name));
}
