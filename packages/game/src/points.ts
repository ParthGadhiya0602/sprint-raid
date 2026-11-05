import { isValidCard, type Card, type ScaleId } from './scale';

const TSHIRT_HP: Record<string, number> = { XS: 1, S: 2, M: 3, L: 5, XL: 8 };

/** A card as boss HP / story points; null for '?', '☕' or cards not on the scale. */
export function cardHp(card: Card, scaleId: ScaleId): number | null {
  if (!isValidCard(card, scaleId)) return null;
  if (scaleId === 'tshirt') return TSHIRT_HP[card] ?? null;
  const n = Number(card);
  return Number.isFinite(n) ? n : null;
}

/** Jira story points as a card on the scale, or null when they don't map (T-shirt never maps). */
export function pointsToCard(points: number | null, scaleId: ScaleId): Card | null {
  if (points === null || scaleId !== 'fibonacci') return null;
  const card = String(points);
  return isValidCard(card, scaleId) && cardHp(card, scaleId) !== null ? card : null;
}
