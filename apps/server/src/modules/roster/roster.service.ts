import { isUuid } from "../../shared/ids";
import type { RosterMember, RosterRepository } from "./roster.repository";

export class RosterService {
  constructor(private readonly roster: RosterRepository) {}

  add(teamId: string, name: string): Promise<RosterMember> {
    return this.roster.upsert(teamId, name);
  }

  list(teamId: string): Promise<RosterMember[]> {
    return this.roster.listByTeam(teamId);
  }

  async findMember(
    teamId: string,
    memberId: string,
  ): Promise<RosterMember | null> {
    return isUuid(memberId) ? this.roster.findInTeam(teamId, memberId) : null;
  }
}
