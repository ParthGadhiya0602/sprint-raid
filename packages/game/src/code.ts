import type { Rng } from './scale';

// No 0/O, 1/I/L — easy to read off a big screen.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateRoomCode(rng: Rng): string {
  let code = '';
  for (let i = 0; i < 6; i++) code += ALPHABET[Math.floor(rng() * ALPHABET.length)];
  return code;
}
