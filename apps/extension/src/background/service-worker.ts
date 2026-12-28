import type { ExtensionRequest } from '../shared/messages';
import { PairingStore } from '../shared/pairing';
import { handle } from './requests';

const pairings = new PairingStore();

chrome.runtime.onMessage.addListener((req: ExtensionRequest, sender, sendResponse) => {
  // Only this extension's own content scripts and popup may ask.
  if (sender.id !== chrome.runtime.id) return false;
  pairings
    .get()
    .then((pairing) => handle(req, pairing))
    .then(sendResponse)
    .catch((err: unknown) => sendResponse({ ok: false, message: err instanceof Error ? err.message : 'Something went wrong' }));
  return true; // async response
});
