export type ScaleId = 'fibonacci' | 'tshirt';
export type Card = string;
export type Vote = { memberId: string; card: Card };
/** Returns a value in [0, 1). */
export type Rng = () => number;

export const SCALES: Record<ScaleId, readonly Card[]> = {
  fibonacci: ['0', '1', '2', '3', '5', '8', '13', '21', '?', '☕'],
  tshirt: ['XS', 'S', 'M', 'L', 'XL', '?', '☕'],
};

const NON_NUMERIC = new Set<Card>(['?', '☕']);

/** Index among the scale's numeric cards; null for '?', '☕' or unknown cards. */
export function numericIndex(card: Card, scaleId: ScaleId): number | null {
  if (NON_NUMERIC.has(card)) return null;
  const i = SCALES[scaleId].filter((c) => !NON_NUMERIC.has(c)).indexOf(card);
  return i === -1 ? null : i;
}

export function isValidCard(card: Card, scaleId: ScaleId): boolean {
  return SCALES[scaleId].includes(card);
}

function numericVotes(votes: Vote[], scaleId: ScaleId) {
  return votes.flatMap((v) => {
    const idx = numericIndex(v.card, scaleId);
    return idx === null ? [] : [{ memberId: v.memberId, idx }];
  });
}

export function shouldShowdown(votes: Vote[], scaleId: ScaleId, threshold = 2): boolean {
  const nums = numericVotes(votes, scaleId);
  if (nums.length < 2) return false;
  const idx = nums.map((n) => n.idx);
  return Math.max(...idx) - Math.min(...idx) > threshold;
}

export function pickOutliers(votes: Vote[], scaleId: ScaleId, rng: Rng): { high: string; low: string } | null {
  if (!shouldShowdown(votes, scaleId, 0)) return null;
  const nums = numericVotes(votes, scaleId);
  const idx = nums.map((n) => n.idx);
  const pick = (target: number) => {
    const tied = nums.filter((n) => n.idx === target);
    return tied[Math.floor(rng() * tied.length)].memberId;
  };
  return { high: pick(Math.max(...idx)), low: pick(Math.min(...idx)) };
}
