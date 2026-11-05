/**
 * Demo data: a team with a finished grooming session, a sprint ready for its retro,
 * and an earlier retro (streaks, previous actions). Safe to re-run: it replaces only seed data.
 *
 *   docker compose exec server pnpm --filter @sprint-raid/server seed
 *   DATABASE_URL=postgres://sr:sr@localhost:5433/sprint_raid pnpm --filter @sprint-raid/server seed
 */
import { randomUUID } from 'node:crypto';
import { scoreRiskHunter, type Card } from '@sprint-raid/game';
import { loadEnv } from '../src/config/env';
import { Container } from '../src/container';
import { Migrator } from '../src/db/migrator';

const TEAM_NAME = 'Payments Squad';
const ROSTER = ['Riya', 'Arjun', 'Meera', 'Dev', 'Kabir', 'Sana'] as const;
type Name = (typeof ROSTER)[number];
const DAY = 24 * 60 * 60 * 1000;

const STORIES: [string, string][] = [
  ['PAY-140', 'Add password reset by email'],
  ['PAY-141', 'Show order history page'],
  ['PAY-142', 'Rate-limit login attempts'],
  ['PAY-143', 'Export invoices as CSV'],
  ['PAY-144', 'Apple Pay at checkout'],
  ['PAY-145', 'Refund webhook retries'],
  ['PAY-146', 'Fraud score on large orders'],
  ['PAY-147', 'Saved cards vault'],
  ['PAY-148', 'Invoice PDF branding'],
  ['PAY-149', 'Dark mode toggle'],
  ['PAY-150', 'Currency switcher'],
  ['PAY-151', 'Receipt emails in Hindi'],
];

/** First votes per story (roster order), agreed points, showdowns. Agreed sum for PAY-140..147 = 48. */
const GROOMED: { key: string; votes: Card[]; agreed: Card; showdowns: number }[] = [
  // Kabir (13) was the outlier; if the retro's hindsight says 13, he gets a "told you so".
  { key: 'PAY-140', votes: ['3', '3', '5', '3', '13', '5'], agreed: '8', showdowns: 1 },
  { key: 'PAY-141', votes: ['5', '5', '5', '3', '5', '8'], agreed: '5', showdowns: 0 },
  { key: 'PAY-142', votes: ['2', '13', '8', '8', '8', '5'], agreed: '13', showdowns: 1 },
  { key: 'PAY-143', votes: ['3', '3', '2', '3', '5', '3'], agreed: '3', showdowns: 0 },
  { key: 'PAY-144', votes: ['5', '5', '8', '5', '5', '5'], agreed: '5', showdowns: 0 },
  { key: 'PAY-145', votes: ['8', '8', '8', '5', '8', '13'], agreed: '8', showdowns: 0 },
  { key: 'PAY-146', votes: ['3', '2', '3', '3', '3', '3'], agreed: '3', showdowns: 0 },
  { key: 'PAY-147', votes: ['3', '3', '3', '3', '2', '3'], agreed: '3', showdowns: 0 },
];

async function main(): Promise<void> {
  const container = new Container(loadEnv());
  const { db, services } = container;
  const { sql } = db;
  try {
    await new Migrator(db).run();
    const removed = await sql`delete from teams where seed and name = ${TEAM_NAME}`;

    const { teamId, facilitatorKey } = await services.teams.create(TEAM_NAME, 'fibonacci');
    await sql`update teams set seed = true where id = ${teamId}`;
    const team = await services.teams.getOrThrow(teamId);
    const ids = {} as Record<Name, string>;
    for (const name of ROSTER) ids[name] = (await services.roster.add(teamId, name)).id;
    const votesOf = (cards: Card[]) => Object.fromEntries(ROSTER.map((n, i) => [ids[n], cards[i]]));

    await services.stories.importCsv(teamId, ['key,title', ...STORIES.map(([k, t]) => `${k},${t}`)].join('\n'));
    const storyId = new Map((await services.stories.listAll(teamId)).map((s) => [s.key, s.id]));

    // Earlier sprint + ended retro (2 weeks ago): streaks and previous actions.
    for (const [key, points] of [['PAY-150', '5'], ['PAY-151', '3']] as const) {
      await sql`update stories set agreed_points = ${points} where id = ${storyId.get(key)!}`;
    }
    const s41 = await services.sprints.createManual(team, {
      source: 'manual', name: 'Sprint 41', startsAt: new Date(Date.now() - 28 * DAY), endsAt: new Date(Date.now() - 14 * DAY),
      storyIds: [storyId.get('PAY-150')!, storyId.get('PAY-151')!],
    });
    for (const key of ['PAY-150', 'PAY-151']) await services.sprints.setDone(team, s41.sprintId, storyId.get(key)!, true);
    const oldRetro = await services.sessions.createRetro(teamId, s41.sprintId);
    await services.retros.records.saveOracle(oldRetro.sessionId, [
      { memberId: ids.Meera, points: 6, exactHits: 2 },
      { memberId: ids.Kabir, points: 3, exactHits: 1 },
      { memberId: ids.Riya, points: 1, exactHits: 0 },
    ]);
    await services.retros.records.insertAction(teamId, oldRetro.sessionId, { id: randomUUID(), text: 'Freeze scope after day 2 unless critical', ownerId: ids.Kabir, cardId: null });
    await services.retros.records.insertAction(teamId, oldRetro.sessionId, { id: randomUUID(), text: 'Fix the flaky checkout test suite', ownerId: null, cardId: null });
    await services.retros.records.endSession(oldRetro.sessionId);
    await sql`update sessions set created_at = now() - interval '14 days', ended_at = now() - interval '14 days' + interval '1 hour' where id = ${oldRetro.sessionId}`;

    // Grooming (10 days ago): 8 stories agreed, 2 showdowns, Dev was the Risk Hunter.
    const grooming = await services.sessions.create(teamId, 2);
    for (const g of GROOMED) {
      await services.sessions.saveStoryResult({
        sessionId: grooming.sessionId, storyId: storyId.get(g.key)!, firstVotes: votesOf(g.votes), finalVotes: votesOf(g.votes),
        agreedPoints: g.agreed, parked: false, showdowns: g.showdowns,
      });
    }
    const guesses = { [ids.Riya]: ids.Arjun, [ids.Arjun]: ids.Kabir, [ids.Meera]: ids.Dev, [ids.Kabir]: ids.Sana, [ids.Sana]: ids.Arjun };
    await services.sessions.finish(grooming.sessionId, {
      hunterMemberId: ids.Dev, riskRaised: 'Reset links must expire when the password changes', riskWasReal: true, guesses,
      points: scoreRiskHunter({ hunterId: ids.Dev, guesses, riskWasReal: true }),
    });
    await sql`update sessions set created_at = now() - interval '10 days', ended_at = now() - interval '10 days' + interval '1 hour' where id = ${grooming.sessionId}`;

    // Sprint 42: 48 HP committed, 6 of 8 stories done, ready for its retro.
    const s42 = await services.sprints.createManual(team, {
      source: 'manual', name: 'Sprint 42', startsAt: new Date(Date.now() - 13 * DAY), endsAt: new Date(),
      storyIds: GROOMED.map((g) => storyId.get(g.key)!),
    });
    for (const g of GROOMED.slice(0, 6)) await services.sprints.setDone(team, s42.sprintId, storyId.get(g.key)!, true);
    const summary = await services.sprints.summary(team, s42.sprintId);

    console.log(`${removed.count ? 'Replaced' : 'Created'} demo team "${TEAM_NAME}"`);
    console.log(`  roster ${ROSTER.length}, stories ${STORIES.length}, Sprint 42: ${summary.done}/${summary.committed} HP, ${summary.doneCount}/${summary.storyCount} done`);
    console.log(`  facilitator link: ${container.env.WEB_ORIGIN}/t/${teamId}#key=${encodeURIComponent(facilitatorKey)}`);
    console.log('  open it, then Sprints → Sprint 42 → Start retro');
  } finally {
    await db.close();
  }
}

main().catch((err: unknown) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
