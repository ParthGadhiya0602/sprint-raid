import type { Card, Rng } from '@sprint-raid/game';
import type { Socket } from 'socket.io';

export interface SocketData {
  kind?: 'grooming' | 'retro';
  code?: string;
  memberId?: string;
  isFacilitator?: boolean;
}

export type RoomSocket = Socket & { data: SocketData };

/** Facilitator controls sent over `fac:action`. */
export type FacilitatorAction =
  | { type: 'startStory'; storyIdx: number }
  | { type: 'reveal' }
  | { type: 'startShowdown' }
  | { type: 'nextSpeaker' }
  | { type: 'endShowdown' }
  | { type: 'agree'; points: Card }
  | { type: 'park' }
  | { type: 'openHunterGuess' }
  | { type: 'endSession'; riskWasReal: boolean };

export interface Clock {
  rng: Rng;
  now: () => number;
}
