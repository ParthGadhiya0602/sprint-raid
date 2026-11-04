/** The facilitator key per team, in localStorage (`sr_fac_<teamId>`). */
export class FacilitatorKeyStore {
  private static key(teamId: string) {
    return `sr_fac_${teamId}`;
  }

  get(teamId: string): string | null {
    try {
      return window.localStorage.getItem(FacilitatorKeyStore.key(teamId));
    } catch {
      return null; // storage blocked (private mode): caller treats it as "no key"
    }
  }

  set(teamId: string, facilitatorKey: string): void {
    try {
      window.localStorage.setItem(FacilitatorKeyStore.key(teamId), facilitatorKey);
    } catch (err) {
      throw new Error('This browser blocks local storage, so the facilitator key cannot be saved', { cause: err });
    }
  }

  /**
   * Moves `#key=...` from the URL fragment into storage and removes it from the address bar.
   * The key lives in the fragment (never the query string) so it is never sent to a server.
   */
  captureFromHash(teamId: string): string | null {
    const fromHash = new URLSearchParams(window.location.hash.slice(1)).get('key');
    if (fromHash) {
      this.set(teamId, fromHash);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    return this.get(teamId);
  }
}

export const facilitatorKeys = new FacilitatorKeyStore();
