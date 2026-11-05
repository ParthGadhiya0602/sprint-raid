'use client';

import type { Card, PublicRetroView, RetroColumn, RetroPhase } from '@sprint-raid/game';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { env } from '@/config/env';
import { errorMessage } from '@/lib/errors';
import { RoomConnection, type RoomJoin } from './room-connection';

/** Facilitator controls sent over `retro:fac`. */
export type RetroFacilitatorAction =
  | { type: 'next'; from: RetroPhase }
  | { type: 'hindsightReveal' }
  | { type: 'hindsightConfirm'; value: Card | null; storyId: string }
  | { type: 'prevActionDone'; actionId: string; done: boolean }
  | { type: 'addAction'; text: string; ownerId: string | null; cardId: string | null }
  | { type: 'removeAction'; actionId: string };

export interface RetroActions {
  hindsightVote(card: Card): void;
  shoutout(toId: string, text: string): void;
  addCard(column: RetroColumn, text: string, anonymous: boolean): void;
  deleteCard(cardId: string): void;
  dot(cardId: string): void;
  undot(cardId: string): void;
  act(action: RetroFacilitatorAction): void;
}

export interface UseRetro {
  retro: PublicRetroView | null;
  error: string | null;
  dismissError(): void;
  connected: boolean;
  actions: RetroActions;
}

/** Connects to a retro room while `join` is set; mirrors useRoom. */
export function useRetro(join: RoomJoin | null): UseRetro {
  const [retro, setRetro] = useState<PublicRetroView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const connection = useRef<RoomConnection | null>(null);
  const joinKey = join ? JSON.stringify(join) : null;

  useEffect(() => {
    setRetro(null);
    setError(null);
    setConnected(false);
    if (!joinKey) return;
    const conn = new RoomConnection(env.socketUrl);
    connection.current = conn;
    conn.onRetro(setRetro);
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
      setError('Not connected to the retro');
      return;
    }
    try {
      setError(null);
      send(conn);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  const actions = useMemo<RetroActions>(
    () => ({
      hindsightVote: (card) => run((c) => c.retro('hindsightVote', { card })),
      shoutout: (toId, text) => run((c) => c.retro('shoutout', { toId, text })),
      addCard: (column, text, anonymous) => run((c) => c.retro('card', { column, text, anonymous })),
      deleteCard: (cardId) => run((c) => c.retro('deleteCard', { cardId })),
      dot: (cardId) => run((c) => c.retro('dot', { cardId })),
      undot: (cardId) => run((c) => c.retro('undot', { cardId })),
      act: (action) => run((c) => c.retro('fac', action)),
    }),
    [run],
  );

  const dismissError = useCallback(() => setError(null), []);
  return { retro, error, dismissError, connected, actions };
}
