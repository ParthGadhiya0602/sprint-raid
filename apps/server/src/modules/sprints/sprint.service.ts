import { cardHp, pointsToCard, type Card, type ScaleId } from '@sprint-raid/game';
import type { Executor } from '../../db/database';
import { BadRequestError, ConflictError, NotFoundError } from '../../shared/http-errors';
import { isUuid } from '../../shared/ids';
import type { StoryRepository } from '../stories/story.repository';
import type { JiraIssuePayload } from '../stories/story.schemas';
import type { Team } from '../teams/team.repository';
import { DuplicateJiraSprintError, type SprintRepository, type SprintRow, type SprintStoryRow } from './sprint.repository';
import type { CreateJiraSprint, CreateManualSprint } from './sprint.schemas';

export interface SprintSummary {
  id: string;
  name: string;
  startsAt: Date;
  endsAt: Date;
  source: 'manual' | 'jira';
  jiraSprintId: number | null;
  /** HP committed at creation; frozen. */
  committed: number;
  /** HP of done stories. */
  done: number;
  storyCount: number;
  doneCount: number;
}

export interface SprintStory {
  storyId: string;
  key: string | null;
  title: string;
  points: Card | null;
  hp: number | null;
  done: boolean;
}

const DEFAULT_SPRINT_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

export class SprintService {
  constructor(
    private readonly sprints: SprintRepository,
    private readonly stories: StoryRepository,
  ) {}

  async list(team: Team): Promise<SprintSummary[]> {
    const rows = await this.sprints.listForTeam(team.id);
    const stories = await this.sprints.storiesFor(rows.map((r) => r.id));
    return rows.map((r) => SprintService.summarise(r, stories.filter((s) => s.sprintId === r.id), team.scaleId));
  }

  async detail(team: Team, sprintId: string): Promise<{ summary: SprintSummary; stories: SprintStory[] }> {
    const sprint = await this.getOrThrow(team.id, sprintId);
    const rows = await this.sprints.storiesFor([sprint.id]);
    return {
      summary: SprintService.summarise(sprint, rows, team.scaleId),
      stories: rows.map((s) => SprintService.toStory(s, team.scaleId)),
    };
  }

  async createManual(team: Team, body: CreateManualSprint): Promise<{ sprintId: string }> {
    const ids = [...new Set(body.storyIds)];
    const sprintId = await this.sprints.transaction(async (tx) => {
      const estimated = await this.sprints.estimatedStories(tx, team.id, ids);
      if (estimated.length !== ids.length) throw new BadRequestError('Only estimated stories can go into a sprint');
      const id = await this.sprints.insert(tx, {
        teamId: team.id,
        name: body.name,
        source: 'manual',
        jiraSprintId: null,
        startsAt: body.startsAt,
        endsAt: body.endsAt,
        committedHp: SprintService.sumHp(estimated.map((s) => s.agreedPoints), team.scaleId),
      });
      await this.sprints.upsertStories(tx, id, estimated.map((s) => ({ storyId: s.id, points: s.agreedPoints, done: false })));
      return id;
    });
    return { sprintId };
  }

  async createFromJira(team: Team, body: CreateJiraSprint): Promise<{ sprintId: string }> {
    const startsAt = body.startsAt ?? new Date();
    const endsAt = body.endsAt ?? new Date(startsAt.getTime() + DEFAULT_SPRINT_DAYS * DAY_MS);
    if (endsAt <= startsAt) throw new BadRequestError('The end date must be after the start date');
    try {
      const sprintId = await this.sprints.transaction(async (tx) => {
        const rows = await this.jiraRows(tx, team, body.issues);
        const id = await this.sprints.insert(tx, {
          teamId: team.id,
          name: body.name,
          source: 'jira',
          jiraSprintId: body.jiraSprintId,
          startsAt,
          endsAt,
          committedHp: SprintService.sumHp(rows.map((r) => r.points), team.scaleId),
        });
        await this.sprints.upsertStories(tx, id, rows);
        return id;
      });
      return { sprintId };
    } catch (err) {
      if (err instanceof DuplicateJiraSprintError) throw new ConflictError('This Jira sprint is already in Sprint Raid');
      throw err;
    }
  }

  /** Re-reads statuses sent by the extension. New issues join the sprint (scope creep); committed HP never changes. */
  async jiraSync(team: Team, sprintId: string, issues: JiraIssuePayload[]): Promise<SprintSummary> {
    const sprint = await this.getOrThrow(team.id, sprintId);
    if (sprint.source !== 'jira') throw new ConflictError('Only Jira sprints sync from Jira');
    await this.sprints.transaction(async (tx) => {
      await this.sprints.upsertStories(tx, sprint.id, await this.jiraRows(tx, team, issues));
    });
    return (await this.detail(team, sprint.id)).summary;
  }

  async setDone(team: Team, sprintId: string, storyId: string, done: boolean): Promise<SprintSummary> {
    const sprint = await this.getOrThrow(team.id, sprintId);
    if (sprint.source !== 'manual') throw new ConflictError('Jira sprints follow Jira: use Sync in the Jira panel');
    if (!isUuid(storyId) || !(await this.sprints.setDone(sprint.id, storyId, done))) {
      throw new NotFoundError('That story is not in this sprint');
    }
    return (await this.detail(team, sprint.id)).summary;
  }

  /** Done stories of a sprint, for the retro's hindsight vote. */
  async doneStories(team: Team, sprintId: string): Promise<SprintStory[]> {
    return (await this.detail(team, sprintId)).stories.filter((s) => s.done);
  }

  /** A retro only looks back at finished work. */
  async assertDone(team: Team, sprintId: string, storyIds: string[]): Promise<void> {
    const done = new Set((await this.doneStories(team, sprintId)).map((s) => s.storyId));
    if (!storyIds.every((id) => done.has(id))) throw new BadRequestError('Only done stories of this sprint can go into its retro');
  }

  async summary(team: Team, sprintId: string): Promise<SprintSummary> {
    return (await this.detail(team, sprintId)).summary;
  }

  async getOrThrow(teamId: string, sprintId: string): Promise<SprintRow> {
    const sprint = isUuid(sprintId) ? await this.sprints.findForTeam(teamId, sprintId) : null;
    if (!sprint) throw new NotFoundError('Sprint not found');
    return sprint;
  }

  /** Upserts the issues as stories; points = Jira points as a card, else the story's agreed points. */
  private async jiraRows(tx: Executor, team: Team, issues: JiraIssuePayload[]) {
    const { idsByKey } = await this.stories.upsertJira(tx, team.id, team.scaleId, issues);
    const agreed = await this.sprints.agreedPoints(tx, [...idsByKey.values()]);
    return issues.map((issue) => {
      const storyId = idsByKey.get(issue.key)!;
      return {
        storyId,
        points: pointsToCard(issue.points, team.scaleId) ?? agreed.get(storyId) ?? null,
        done: issue.statusCategory === 'done',
      };
    });
  }

  private static sumHp(points: (Card | null)[], scaleId: ScaleId): number {
    return points.reduce((sum, p) => sum + (p === null ? 0 : (cardHp(p, scaleId) ?? 0)), 0);
  }

  private static toStory(s: SprintStoryRow, scaleId: ScaleId): SprintStory {
    return {
      storyId: s.storyId,
      key: s.key,
      title: s.title,
      points: s.points,
      hp: s.points === null ? null : cardHp(s.points, scaleId),
      done: s.doneAt !== null,
    };
  }

  private static summarise(sprint: SprintRow, rows: SprintStoryRow[], scaleId: ScaleId): SprintSummary {
    const done = rows.filter((s) => s.doneAt !== null);
    return {
      id: sprint.id,
      name: sprint.name,
      startsAt: sprint.startsAt,
      endsAt: sprint.endsAt,
      source: sprint.source,
      jiraSprintId: sprint.jiraSprintId,
      committed: sprint.committedHp,
      done: SprintService.sumHp(done.map((s) => s.points), scaleId),
      storyCount: rows.length,
      doneCount: done.length,
    };
  }
}
