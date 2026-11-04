import type { Card } from '@sprint-raid/game';
import { sql } from '../../db/client';

export interface StoryResult {
  sessionId: string;
  storyId: string;
  firstVotes: Record<string, Card>;
  finalVotes: Record<string, Card>;
  agreedPoints: Card | null;
  parked: boolean;
  showdowns: number;
}

export interface HunterResult {
  sessionId: string;
  hunterMemberId: string;
  riskRaised: string | null;
  riskWasReal: boolean;
  guesses: Record<string, string>;
  points: Record<string, number>;
}

/** Records the result and stamps the agreed points on the story. */
export async function saveStoryResult(r: StoryResult): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`
      insert into story_results (session_id, story_id, first_votes, final_votes, agreed_points, parked, showdowns)
      values (${r.sessionId}, ${r.storyId}, ${tx.json(r.firstVotes)}, ${tx.json(r.finalVotes)},
              ${r.agreedPoints}, ${r.parked}, ${r.showdowns})`;
    if (!r.parked) await tx`update stories set agreed_points = ${r.agreedPoints} where id = ${r.storyId}`;
  });
}

/** Records the hunter outcome and ends the session in one transaction. */
export async function saveHunterResultAndEnd(r: HunterResult): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`
      insert into risk_hunter_results (session_id, hunter_member_id, risk_raised, risk_was_real, guesses, points)
      values (${r.sessionId}, ${r.hunterMemberId}, ${r.riskRaised}, ${r.riskWasReal}, ${tx.json(r.guesses)}, ${tx.json(r.points)})`;
    await tx`update sessions set ended_at = now() where id = ${r.sessionId}`;
  });
}
