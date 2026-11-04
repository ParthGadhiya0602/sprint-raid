import type { Card, ScaleId } from '@sprint-raid/game';

/** Caption under a card value: PTS / SIZE / CLARITY / PASS. */
export function cardCaption(card: Card, scaleId: ScaleId): string {
  if (card === '?') return 'Clarity';
  if (card === '☕') return 'Pass';
  return scaleId === 'tshirt' ? 'Size' : 'Pts';
}
