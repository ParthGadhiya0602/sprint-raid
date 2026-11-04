import { expect, test } from 'vitest';
import { pickOutliers, shouldShowdown, type Vote } from '../src/scale';

const v = (cards: string[]): Vote[] => cards.map((card, i) => ({ memberId: `m${i}`, card }));

test('triggers when more than 2 cards apart', () => {
  expect(shouldShowdown(v(['2', '3', '13']), 'fibonacci')).toBe(true); // idx 2..6
  expect(shouldShowdown(v(['3', '5', '8']), 'fibonacci')).toBe(false); // idx 3..5 = 2
});

test('ignores non-numeric cards', () => {
  expect(shouldShowdown(v(['?', '☕', '3', '5']), 'fibonacci')).toBe(false);
});

test('needs two numeric votes', () => {
  expect(shouldShowdown(v(['0', '?']), 'fibonacci')).toBe(false);
  expect(pickOutliers(v(['8']), 'fibonacci', () => 0)).toBeNull();
});

test('works on t-shirt scale', () => {
  expect(shouldShowdown(v(['XS', 'XL']), 'tshirt')).toBe(true); // idx 0..4
});

test('ties broken by rng', () => {
  const votes = [
    { memberId: 'a', card: '13' },
    { memberId: 'b', card: '13' },
    { memberId: 'c', card: '1' },
  ];
  expect(pickOutliers(votes, 'fibonacci', () => 0.99)).toEqual({ high: 'b', low: 'c' });
  expect(pickOutliers(votes, 'fibonacci', () => 0)).toEqual({ high: 'a', low: 'c' });
});

test('custom threshold', () => {
  expect(shouldShowdown(v(['3', '8']), 'fibonacci', 1)).toBe(true);
});
