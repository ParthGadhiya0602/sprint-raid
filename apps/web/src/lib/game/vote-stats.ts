import { numericIndex, shouldShowdown, MAX_SHOWDOWNS, SCALES, type Card, type ScaleId } from '@sprint-raid/game';

/** Derived facts about revealed votes: corners, spread, the default agreed points. */
export class VoteStats {
  private readonly numeric: Array<{ memberId: string; card: Card; idx: number }>;

  constructor(
    private readonly votes: Record<string, Card>,
    private readonly scaleId: ScaleId,
  ) {
    this.numeric = Object.entries(votes).flatMap(([memberId, card]) => {
      const idx = numericIndex(card, scaleId);
      return idx === null ? [] : [{ memberId, card, idx }];
    });
  }

  /** Cards apart between the highest and lowest numeric votes. */
  get spread(): number {
    if (this.numeric.length < 2) return 0;
    const idx = this.numeric.map((n) => n.idx);
    return Math.max(...idx) - Math.min(...idx);
  }

  /** Red corner = highest, blue corner = lowest; only when votes differ. */
  corner(memberId: string): 'red' | 'blue' | null {
    if (this.spread === 0) return null;
    const mine = this.numeric.find((n) => n.memberId === memberId);
    if (!mine) return null;
    const idx = this.numeric.map((n) => n.idx);
    if (mine.idx === Math.max(...idx)) return 'red';
    if (mine.idx === Math.min(...idx)) return 'blue';
    return null;
  }

  canShowdown(threshold: number, showdownsUsed: number): boolean {
    const list = Object.entries(this.votes).map(([memberId, card]) => ({ memberId, card }));
    return showdownsUsed < MAX_SHOWDOWNS && shouldShowdown(list, this.scaleId, threshold);
  }

  /**
   * Default agreed points: the card most people chose when one card clearly leads;
   * otherwise the median vote (upper median), so a lone outlier never becomes the default.
   */
  get suggestedPoints(): Card | null {
    if (this.numeric.length === 0) return null;
    const counts = new Map<number, number>();
    for (const n of this.numeric) counts.set(n.idx, (counts.get(n.idx) ?? 0) + 1);
    const top = Math.max(...counts.values());
    const leaders = [...counts].filter(([, c]) => c === top);
    if (top > 1 && leaders.length === 1) return this.numericCards[leaders[0][0]];
    const sorted = this.numeric.map((n) => n.idx).sort((a, b) => a - b);
    return this.numericCards[sorted[Math.floor(sorted.length / 2)]];
  }

  /** Numeric cards of the scale, in order (what can be agreed). */
  get numericCards(): Card[] {
    return SCALES[this.scaleId].filter((c) => numericIndex(c, this.scaleId) !== null);
  }

  /** Count of votes per card, in scale order, for the spread strip. */
  get distribution(): Array<{ card: Card; count: number }> {
    const all = Object.values(this.votes);
    return SCALES[this.scaleId].map((card) => ({ card, count: all.filter((c) => c === card).length }));
  }
}
