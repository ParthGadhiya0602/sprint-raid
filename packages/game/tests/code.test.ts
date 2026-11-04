import { expect, test } from 'vitest';
import { generateRoomCode } from '../src/code';

test('room code alphabet and length', () => {
  for (let i = 0; i < 50; i++) {
    expect(generateRoomCode(Math.random)).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
  }
});
