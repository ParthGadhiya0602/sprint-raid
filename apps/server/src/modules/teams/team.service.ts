import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { ScaleId } from '@sprint-raid/game';
import { NotFoundError, UnauthorizedError } from '../../shared/http-errors';
import { isUuid } from '../../shared/ids';
import * as teamRepository from './team.repository';

export type Team = teamRepository.TeamRow;

const hashKey = (key: string) => createHash('sha256').update(key).digest();

// shortcut: facilitator key instead of accounts, replace with email+password accounts in week 2
export async function createTeam(name: string, scaleId: ScaleId): Promise<{ teamId: string; facilitatorKey: string }> {
  const facilitatorKey = randomBytes(32).toString('base64url');
  const teamId = await teamRepository.insertTeam(name, scaleId, hashKey(facilitatorKey).toString('hex'));
  return { teamId, facilitatorKey };
}

export async function getTeamOrThrow(teamId: string): Promise<Team> {
  // Malformed ids never reach Postgres as invalid uuids.
  const team = isUuid(teamId) ? await teamRepository.findTeam(teamId) : null;
  if (!team) throw new NotFoundError('Team not found');
  return team;
}

export async function verifyFacilitator(teamId: string, key: string | undefined): Promise<boolean> {
  if (!key || !isUuid(teamId)) return false;
  const stored = await teamRepository.findKeyHash(teamId);
  return !!stored && timingSafeEqual(Buffer.from(stored, 'hex'), hashKey(key));
}

export async function assertFacilitator(teamId: string, key: string | undefined): Promise<void> {
  if (!(await verifyFacilitator(teamId, key))) throw new UnauthorizedError();
}
