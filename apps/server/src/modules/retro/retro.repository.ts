import type { ActionItem, Card, PrevAction, RetroCard, Shoutout } from '@sprint-raid/game';
import type { Database } from '../../db/database';

/** Durable record of a retro: one write per meaningful event. */
export class RetroRepository {
  constructor(private readonly db: Database) {}

  async saveHindsight(sessionId: string, storyId: string, value: Card | null, votes: Record<string, Card>): Promise<void> {
    const { sql } = this.db;
    await sql`
      insert into hindsight_results (session_id, story_id, value, votes)
      values (${sessionId}, ${storyId}, ${value}, ${sql.json(votes)})
      on conflict (session_id, story_id) do update set value = excluded.value, votes = excluded.votes`;
  }

  async saveOracle(sessionId: string, rows: { memberId: string; points: number; exactHits: number }[]): Promise<void> {
    await this.db.sql.begin(async (tx) => {
      await tx`delete from oracle_results where session_id = ${sessionId}`;
      for (const r of rows) {
        await tx`insert into oracle_results (session_id, member_id, points, exact_hits)
                 values (${sessionId}, ${r.memberId}, ${r.points}, ${r.exactHits})`;
      }
    });
  }

  async insertShoutout(sessionId: string, s: Shoutout): Promise<void> {
    await this.db.sql`insert into shoutouts (id, session_id, from_id, to_id, text)
                      values (${s.id}, ${sessionId}, ${s.fromId}, ${s.toId}, ${s.text})`;
  }

  async insertCard(sessionId: string, c: RetroCard): Promise<void> {
    await this.db.sql`insert into retro_cards (id, session_id, column_key, text, author_id, anonymous)
                      values (${c.id}, ${sessionId}, ${c.column}, ${c.text}, ${c.authorId}, ${c.anonymous})`;
  }

  async deleteCard(sessionId: string, cardId: string): Promise<void> {
    await this.db.sql`delete from retro_cards where session_id = ${sessionId} and id = ${cardId}`;
  }

  async saveDots(sessionId: string, counts: Record<string, number>): Promise<void> {
    await this.db.sql.begin(async (tx) => {
      await tx`update retro_cards set dots = 0 where session_id = ${sessionId}`;
      for (const [cardId, dots] of Object.entries(counts)) {
        await tx`update retro_cards set dots = ${dots} where session_id = ${sessionId} and id = ${cardId}`;
      }
    });
  }

  async insertAction(teamId: string, sessionId: string, a: ActionItem): Promise<void> {
    await this.db.sql`insert into action_items (id, team_id, session_id, text, owner_id, card_id)
                      values (${a.id}, ${teamId}, ${sessionId}, ${a.text}, ${a.ownerId}, ${a.cardId})`;
  }

  async deleteAction(sessionId: string, actionId: string): Promise<void> {
    await this.db.sql`delete from action_items where session_id = ${sessionId} and id = ${actionId}`;
  }

  async reviewPrevAction(teamId: string, actionId: string, done: boolean, reviewedIn: string): Promise<void> {
    await this.db.sql`update action_items set done = ${done}, reviewed_in = ${reviewedIn}
                      where team_id = ${teamId} and id = ${actionId}`;
  }

  async endSession(sessionId: string): Promise<void> {
    await this.db.sql`update sessions set ended_at = now() where id = ${sessionId}`;
  }

  /** Actions from the team's most recent ended retro, for the next retro's lobby. */
  async prevActions(teamId: string, currentSessionId: string): Promise<PrevAction[]> {
    const rows = await this.db.sql`
      select a.id, a.text, a.done, r.name as owner_name
      from action_items a left join roster_members r on r.id = a.owner_id
      where a.session_id = (
        select id from sessions
        where team_id = ${teamId} and kind = 'retro' and ended_at is not null and id <> ${currentSessionId}
        order by ended_at desc limit 1)
      order by a.created_at`;
    return rows.map((r) => ({ id: r.id, text: r.text, ownerName: r.owner_name, done: r.done }));
  }
}
