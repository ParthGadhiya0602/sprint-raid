import { randomInt } from 'node:crypto';
import { generateRoomCode } from '@sprint-raid/game';
import { NotFoundError } from '../../shared/http-errors';
import type { HunterResult, ResultRepository, StoryResult } from './result.repository';
import { DuplicateRoomCodeError, type Session, type SessionRepository } from './session.repository';

export class SessionService {
  private static readonly MAX_CODE_ATTEMPTS = 5;

  constructor(
    private readonly sessions: SessionRepository,
    private readonly results: ResultRepository,
  ) {}

  create(teamId: string, threshold: number, storyIds?: string[]): Promise<{ sessionId: string; code: string }> {
    return this.insertWithCode(teamId, { kind: 'grooming', threshold, storyIds });
  }

  createRetro(teamId: string, sprintId: string, storyIds?: string[]): Promise<{ sessionId: string; code: string }> {
    return this.insertWithCode(teamId, { kind: 'retro', sprintId, storyIds });
  }

  private async insertWithCode(teamId: string, opts: Parameters<SessionRepository['insert']>[2]): Promise<{ sessionId: string; code: string }> {
    for (let attempt = 1; attempt <= SessionService.MAX_CODE_ATTEMPTS; attempt++) {
      const code = generateRoomCode(SessionService.cryptoRng);
      try {
        return { sessionId: await this.sessions.insert(teamId, code, opts), code };
      } catch (err) {
        // Recoverable: the code is taken, try another. Anything else is a real failure.
        if (!(err instanceof DuplicateRoomCodeError)) throw err;
      }
    }
    throw new Error(`Could not allocate a free room code after ${SessionService.MAX_CODE_ATTEMPTS} attempts`);
  }

  findByCode(code: string): Promise<Session | null> {
    return this.sessions.findByCode(code.toUpperCase());
  }

  async getByCodeOrThrow(code: string): Promise<Session> {
    const session = await this.findByCode(code);
    if (!session) throw new NotFoundError('Room not found');
    return session;
  }

  saveStoryResult(result: StoryResult): Promise<void> {
    return this.results.saveStoryResult(result);
  }

  /** Ends a session, recording the Risk Hunter outcome when there was one. */
  async finish(sessionId: string, hunter: Omit<HunterResult, 'sessionId'> | null): Promise<void> {
    if (hunter) await this.results.saveHunterResultAndEnd({ sessionId, ...hunter });
    else await this.sessions.markEnded(sessionId);
  }

  private static cryptoRng(): number {
    return randomInt(0, 2 ** 32) / 2 ** 32;
  }
}
