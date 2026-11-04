import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { ScaleId } from '@sprint-raid/game';
import { NotFoundError, UnauthorizedError } from '../../shared/http-errors';
import { isUuid } from '../../shared/ids';
import type { Team, TeamRepository } from './team.repository';

export class TeamService {
  constructor(private readonly teams: TeamRepository) {}

  // shortcut: facilitator key instead of accounts, replace with email+password accounts in week 2
  async create(name: string, scaleId: ScaleId): Promise<{ teamId: string; facilitatorKey: string }> {
    const facilitatorKey = randomBytes(32).toString('base64url');
    const teamId = await this.teams.insert(name, scaleId, TeamService.hash(facilitatorKey).toString('hex'));
    return { teamId, facilitatorKey };
  }

  async getOrThrow(teamId: string): Promise<Team> {
    // Malformed ids never reach Postgres as invalid uuids.
    const team = isUuid(teamId) ? await this.teams.findById(teamId) : null;
    if (!team) throw new NotFoundError('Team not found');
    return team;
  }

  async verifyFacilitator(teamId: string, key: string | undefined): Promise<boolean> {
    if (!key || !isUuid(teamId)) return false;
    const stored = await this.teams.findKeyHash(teamId);
    return !!stored && timingSafeEqual(Buffer.from(stored, 'hex'), TeamService.hash(key));
  }

  async assertFacilitator(teamId: string, key: string | undefined): Promise<void> {
    if (!(await this.verifyFacilitator(teamId, key))) throw new UnauthorizedError();
  }

  private static hash(key: string): Buffer {
    return createHash('sha256').update(key).digest();
  }
}
