import { expect, test } from 'vitest';
import { assignHunter, scoreRiskHunter } from '../src/riskHunter';

test('hunter scores when risk real and majority wrong', () => {
  expect(scoreRiskHunter({ hunterId: 'h', riskWasReal: true, guesses: { a: 'b', b: 'h', c: 'a', h: 'a' } })).toEqual({ h: 5, b: 1 });
});

test('no hunter bonus when half or more guessed right', () => {
  expect(scoreRiskHunter({ hunterId: 'h', riskWasReal: true, guesses: { a: 'h', b: 'c' } })).toEqual({ a: 1 });
});

test('no hunter bonus when risk not real', () => {
  expect(scoreRiskHunter({ hunterId: 'h', riskWasReal: false, guesses: { a: 'b' } })).toEqual({});
});

test('no guesses: hunter scores if risk real', () => {
  expect(scoreRiskHunter({ hunterId: 'h', riskWasReal: true, guesses: {} })).toEqual({ h: 5 });
});

test('assignHunter picks with rng and handles empty', () => {
  expect(assignHunter(['a', 'b', 'c'], () => 0.5)).toBe('b');
  expect(assignHunter([], () => 0)).toBeNull();
});
