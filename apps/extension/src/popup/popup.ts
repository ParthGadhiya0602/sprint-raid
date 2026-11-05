import { PairingStore, parseFacilitatorLink } from '../shared/pairing';

const store = new PairingStore();
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function say(text: string, ok: boolean): void {
  const msg = $('msg');
  msg.textContent = text;
  msg.className = `msg ${ok ? 'ok' : 'err'}`;
}

async function render(): Promise<void> {
  const pairing = await store.get();
  $('unpaired').hidden = !!pairing;
  $('paired').hidden = !pairing;
  if (pairing) {
    $('team').textContent = pairing.teamName;
    $('origin').textContent = pairing.origin;
  }
}

/** Checks the key against the server before storing anything. */
async function pair(): Promise<void> {
  try {
    const { origin, teamId, key } = parseFacilitatorLink($<HTMLInputElement>('link').value);
    const host = new URL(origin).hostname;
    if (host === '127.0.0.1') throw new Error('Use localhost instead of 127.0.0.1 in the link');
    const isLocal = host === 'localhost';
    if (!isLocal && !(await chrome.permissions.request({ origins: [`${origin}/*`] }))) {
      throw new Error(`Allow access to ${origin} to pair`);
    }
    const res = await fetch(`${origin}/api/teams/${teamId}/stories`, { headers: { 'x-facilitator-key': key } });
    if (res.status === 401 || res.status === 404) throw new Error('That facilitator link is not valid any more');
    if (!res.ok) throw new Error(`Sprint Raid said: HTTP ${res.status}`);
    const team = (await (await fetch(`${origin}/api/teams/${teamId}`)).json()) as { name: string };
    await store.set({ origin, teamId, key, teamName: team.name });
    say(`Paired with ${team.name}`, true);
    await render();
  } catch (err) {
    say(err instanceof TypeError ? 'Sprint Raid is not reachable at that address' : (err as Error).message, false);
  }
}

$('pair').addEventListener('click', () => void pair());
$('unpair').addEventListener('click', async () => {
  await store.clear();
  say('Unpaired', true);
  await render();
});
void render();
