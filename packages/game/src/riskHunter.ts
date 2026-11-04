import type { Rng } from './scale';

export const HUNTER_BONUS = 5;
export const CORRECT_GUESS_BONUS = 1;

export function assignHunter(candidateIds: string[], rng: Rng): string | null {
  if (candidateIds.length === 0) return null;
  return candidateIds[Math.floor(rng() * candidateIds.length)];
}

/** Points per member (only members who scored). The hunter's own guess is ignored. */
export function scoreRiskHunter(input: {
  hunterId: string;
  guesses: Record<string, string>;
  riskWasReal: boolean;
}): Record<string, number> {
  const { hunterId, guesses, riskWasReal } = input;
  const points: Record<string, number> = {};
  const guessers = Object.keys(guesses).filter((id) => id !== hunterId);
  const correct = guessers.filter((id) => guesses[id] === hunterId);
  // Nobody caught the hunter (incl. no guesses at all) or fewer than half did.
  const escaped = correct.length === 0 || correct.length < guessers.length / 2;
  if (riskWasReal && escaped) points[hunterId] = HUNTER_BONUS;
  for (const id of correct) points[id] = CORRECT_GUESS_BONUS;
  return points;
}
