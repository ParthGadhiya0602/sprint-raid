/** Remembers, per tab, that the player hid the Risk Hunter banner, so it stays collapsed (screen-share safety). */
export class HunterBannerStore {
  private static key(code: string) {
    return `sr_hunter_hidden_${code}`;
  }

  isHidden(code: string): boolean {
    try {
      return window.sessionStorage.getItem(HunterBannerStore.key(code)) === '1';
    } catch {
      return false;
    }
  }

  setHidden(code: string): void {
    try {
      window.sessionStorage.setItem(HunterBannerStore.key(code), '1');
    } catch {
      // Storage blocked: the banner still collapses for this page view, it just won't be remembered.
    }
  }
}

export const hunterBanner = new HunterBannerStore();
