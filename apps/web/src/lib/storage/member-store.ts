/** Which roster member this device is, per team, in a cookie (`sr_member_<teamId>`, 180 days). */
export class MemberStore {
  private static readonly MAX_AGE_SECONDS = 180 * 24 * 60 * 60;

  private static key(teamId: string) {
    return `sr_member_${teamId}`;
  }

  get(teamId: string): string | null {
    const name = `${MemberStore.key(teamId)}=`;
    const entry = document.cookie.split('; ').find((c) => c.startsWith(name));
    return entry ? decodeURIComponent(entry.slice(name.length)) : null;
  }

  set(teamId: string, memberId: string): void {
    document.cookie = `${MemberStore.key(teamId)}=${encodeURIComponent(memberId)}; max-age=${MemberStore.MAX_AGE_SECONDS}; path=/; samesite=lax`;
  }

  clear(teamId: string): void {
    document.cookie = `${MemberStore.key(teamId)}=; max-age=0; path=/; samesite=lax`;
  }
}

export const memberStore = new MemberStore();
