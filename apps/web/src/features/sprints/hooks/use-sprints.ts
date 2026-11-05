'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, type NewManualSprint, type SprintSummary } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** The team's sprints, newest first, plus manual sprint creation. */
export function useSprints(teamId: string, facilitatorKey: string | null) {
  const [sprints, setSprints] = useState<SprintSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!facilitatorKey) return;
    try {
      setSprints(await api.sprints.list(teamId, facilitatorKey));
    } catch (err) {
      setError(errorMessage(err, 'Could not load the sprints'));
    }
  }, [teamId, facilitatorKey]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** Throws so the dialog can show the message next to the form. */
  const createManual = useCallback(
    async (sprint: NewManualSprint) => {
      if (!facilitatorKey) throw new Error('Facilitator key needed');
      await api.sprints.createManual(teamId, facilitatorKey, sprint);
      await reload();
    },
    [teamId, facilitatorKey, reload],
  );

  return { sprints, error, reload, createManual, dismissError: () => setError(null) };
}
