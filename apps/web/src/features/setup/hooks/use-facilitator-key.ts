'use client';

import { useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errors';
import { facilitatorKeys } from '@/lib/storage/facilitator-key-store';

interface FacilitatorKeyState {
  /** False until storage has been read on the client. */
  ready: boolean;
  key: string | null;
  error: string | null;
}

/** Reads `#key=` from the URL into storage (then strips it), and returns the stored key. */
export function useFacilitatorKey(teamId: string | null): FacilitatorKeyState {
  const [state, setState] = useState<FacilitatorKeyState>({ ready: false, key: null, error: null });
  useEffect(() => {
    if (!teamId) return;
    try {
      setState({ ready: true, key: facilitatorKeys.captureFromHash(teamId), error: null });
    } catch (err) {
      setState({ ready: true, key: null, error: errorMessage(err) });
    }
  }, [teamId]);
  return state;
}
