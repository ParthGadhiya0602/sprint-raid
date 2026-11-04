'use client';

import type { Card, PublicRoomView } from '@sprint-raid/game';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { env } from '@/config/env';
import { errorMessage } from '@/lib/errors';
import { RoomConnection, type FacilitatorAction, type RoomJoin } from './room-connection';

export interface RoomActions {
  vote(card: Card): void;
  clearVote(): void;
  raiseRisk(text: string): void;
  guess(guessId: string): void;
  act(action: FacilitatorAction): void;
}

export interface UseRoom {
  room: PublicRoomView | null;
  error: string | null;
  dismissError(): void;
  connected: boolean;
  actions: RoomActions;
}

/** Connects to a room while `join` is set; reconnects when it changes. */
export function useRoom(join: RoomJoin | null): UseRoom {
  const [room, setRoom] = useState<PublicRoomView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const connection = useRef<RoomConnection | null>(null);
  // Stable dependency: a new object with the same values must not reconnect.
  const joinKey = join ? JSON.stringify(join) : null;

  useEffect(() => {
    setRoom(null);
    setError(null);
    setConnected(false);
    if (!joinKey) return;
    const conn = new RoomConnection(env.socketUrl);
    connection.current = conn;
    conn.onRoom(setRoom);
    conn.onError(setError);
    conn.onConnectionChange(setConnected);
    conn.connect(JSON.parse(joinKey) as RoomJoin);
    return () => {
      conn.disconnect();
      if (connection.current === conn) connection.current = null;
    };
  }, [joinKey]);

  const run = useCallback((send: (conn: RoomConnection) => void) => {
    const conn = connection.current;
    if (!conn) {
      setError('Not connected to the room');
      return;
    }
    try {
      setError(null);
      send(conn);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  const actions = useMemo<RoomActions>(
    () => ({
      vote: (card) => run((c) => c.vote(card)),
      clearVote: () => run((c) => c.clearVote()),
      raiseRisk: (text) => run((c) => c.raiseRisk(text)),
      guess: (guessId) => run((c) => c.guess(guessId)),
      act: (action) => run((c) => c.facilitatorAction(action)),
    }),
    [run],
  );

  const dismissError = useCallback(() => setError(null), []);

  return { room, error, dismissError, connected, actions };
}
