import type { Pairing } from './messages';

const STORAGE_KEY = 'sr_pairing';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class PairingStore {
  async get(): Promise<Pairing | null> {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    return (data[STORAGE_KEY] as Pairing | undefined) ?? null;
  }

  async set(pairing: Pairing): Promise<void> {
    await chrome.storage.local.set({ [STORAGE_KEY]: pairing });
  }

  async clear(): Promise<void> {
    await chrome.storage.local.remove(STORAGE_KEY);
  }
}

/**
 * Parses the facilitator link from the Sprint Raid setup page: `<origin>/t/<teamId>#key=<key>`.
 * Throws a readable Error for anything else.
 */
export function parseFacilitatorLink(link: string): Omit<Pairing, 'teamName'> {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    throw new Error('That is not a link. Copy the facilitator link from the Sprint Raid setup page.');
  }
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
    throw new Error('The link must start with https:// (http:// only for localhost)');
  }
  const teamId = url.pathname.match(/^\/t\/([^/]+)\/?$/)?.[1] ?? '';
  const key = new URLSearchParams(url.hash.slice(1)).get('key') ?? '';
  if (!UUID.test(teamId) || !key) throw new Error('This is not a facilitator link: it needs /t/<team> and #key=…');
  return { origin: url.origin, teamId, key };
}
