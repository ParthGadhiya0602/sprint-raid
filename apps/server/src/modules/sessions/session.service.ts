import { randomInt } from 'node:crypto';
import { generateRoomCode } from '@sprint-raid/game';
import { NotFoundError } from '../../shared/http-errors';
import * as resultRepository from './result.repository';
import * as sessionRepository from './session.repository';

export type Session = sessionRepository.SessionRow;
export type { HunterResult, StoryResult } from './result.repository';

const cryptoRng = () => randomInt(0, 2 ** 32) / 2 ** 32;
const MAX_CODE_ATTEMPTS = 5;

export async function createSession(teamId: string, threshold: number): Promise<{ sessionId: string; code: string }> {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const code = generateRoomCode(cryptoRng);
    try {
      return { sessionId: await sessionRepository.insert(teamId, code, threshold), code };
    } catch (err) {
      if ((err as { code?: string }).code !== '23505') throw err; // unique violation: try another code
    }
  }
  throw new Error('Could not allocate a room code');
}

export const findByCode = (code: string) => sessionRepository.findByCode(code.toUpperCase());

export async function getByCodeOrThrow(code: string): Promise<Session> {
  const session = await findByCode(code);
  if (!session) throw new NotFoundError('Room not found');
  return session;
}

export const saveStoryResult = resultRepository.saveStoryResult;

/** Ends a session, recording the Risk Hunter outcome when there was one. */
export async function finishSession(sessionId: string, hunter: Omit<resultRepository.HunterResult, 'sessionId'> | null) {
  if (hunter) await resultRepository.saveHunterResultAndEnd({ sessionId, ...hunter });
  else await sessionRepository.markEnded(sessionId);
}
