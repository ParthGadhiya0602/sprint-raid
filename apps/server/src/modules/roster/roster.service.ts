import { isUuid } from '../../shared/ids';
import * as rosterRepository from './roster.repository';

export type RosterMember = rosterRepository.RosterMember;

export const addMember = (teamId: string, name: string) => rosterRepository.upsertMember(teamId, name);
export const listMembers = (teamId: string) => rosterRepository.listMembers(teamId);

export async function findMember(teamId: string, memberId: string): Promise<RosterMember | null> {
  return isUuid(memberId) ? rosterRepository.findMember(teamId, memberId) : null;
}
