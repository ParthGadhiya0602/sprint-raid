import {
  buildLeaderboard,
  createRetro,
  findToldYouSo,
  tallyOracle,
  type LeaderRow,
  type RetroState,
  type RetroStory,
  type ToldYouSo,
} from '@sprint-raid/game';
import type { Session } from '../sessions/session.repository';
import type { SprintService } from '../sprints/sprint.service';
import type { TeamService } from '../teams/team.service';
import type { LeaderboardRepository } from './leaderboard.repository';
import type { RetroRepository } from './retro.repository';

export interface Standings {
  leaderboard: LeaderRow[];
  toldYouSo: ToldYouSo[];
  oracle: { memberId: string; points: number; exactHits: number }[];
}

/** Retro data: builds the starting state from the DB and computes the Oracle standings. */
export class RetroService {
  constructor(
    readonly records: RetroRepository,
    private readonly history: LeaderboardRepository,
    private readonly sprints: SprintService,
    private readonly teams: TeamService,
  ) {}

  async initialState(session: Session): Promise<RetroState> {
    if (!session.sprintId) throw new Error(`Retro ${session.code} has no sprint`);
    const team = await this.teams.getOrThrow(session.teamId);
    const { summary, stories } = await this.sprints.detail(team, session.sprintId);
    const done = stories.filter((s) => s.done && (!session.storyIds || session.storyIds.includes(s.storyId)));
    const groomed = await this.history.groomingResults(done.map((s) => s.storyId));
    const retroStories: RetroStory[] = done.map((s) => {
      const g = groomed.get(s.storyId);
      return { id: s.storyId, key: s.key, title: s.title, agreedPoints: g?.agreed ?? s.points, firstVotes: g?.firstVotes ?? null, showdowns: g?.showdowns ?? 0 };
    });
    return createRetro({
      code: session.code,
      sessionId: session.sessionId,
      sprintId: session.sprintId,
      scaleId: team.scaleId,
      facilitatorSocketKey: team.id,
      boss: { sprintName: summary.name, committed: summary.committed, done: summary.done, defeated: summary.storyCount > 0 && summary.doneCount === summary.storyCount },
      stories: retroStories,
      prevActions: await this.records.prevActions(team.id, session.sessionId),
    });
  }

  /** Oracle points from first votes vs confirmed hindsight, Risk Hunter points, streaks incl. this retro. */
  async standings(s: RetroState): Promise<Standings> {
    const teamId = s.facilitatorSocketKey;
    const scored = s.stories.map((st) => ({ firstVotes: st.firstVotes, hindsight: s.hindsight[st.id] ?? null }));
    const oracle = tallyOracle(scored, s.scaleId);
    const [names, hunter, prior] = await Promise.all([
      this.history.rosterNames(teamId),
      this.history.hunterPoints(teamId, s.sessionId),
      this.history.priorStreaks(teamId, s.sessionId),
    ]);
    const streaks: Record<string, number> = {};
    for (const id of Object.keys(names)) {
      if ((oracle[id]?.exactHits ?? 0) > 0) streaks[id] = (prior[id] ?? 0) + 1;
    }
    const toldYouSo = s.stories.flatMap((st) => {
      const hindsight = s.hindsight[st.id];
      if (!st.firstVotes || !hindsight) return [];
      return findToldYouSo({ firstVotes: st.firstVotes, agreed: st.agreedPoints, hindsight, showdowns: st.showdowns, scaleId: s.scaleId })
        .map((t) => ({ storyKey: st.key, storyTitle: st.title, memberId: t.memberId, firstVote: t.firstVote, hindsight }));
    });
    return {
      leaderboard: buildLeaderboard({ names, oracle, hunter, streaks }),
      toldYouSo,
      oracle: Object.entries(oracle).filter(([id]) => id in names).map(([memberId, o]) => ({ memberId, ...o })),
    };
  }
}
