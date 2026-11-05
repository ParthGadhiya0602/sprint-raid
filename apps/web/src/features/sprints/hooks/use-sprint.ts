'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, type SprintDetail } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** One sprint with its stories; manual sprints can tick stories done. */
export function useSprint(teamId: string, sprintId: string, facilitatorKey: string | null) {
  const [detail, setDetail] = useState<SprintDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!facilitatorKey) return;
    try {
      setDetail(await api.sprints.detail(teamId, facilitatorKey, sprintId));
    } catch (err) {
      setError(errorMessage(err, 'Could not load the sprint'));
    }
  }, [teamId, sprintId, facilitatorKey]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const setDone = useCallback(
    async (storyId: string, done: boolean) => {
      if (!facilitatorKey) return;
      setSaving(storyId);
      setError(null);
      try {
        await api.sprints.setDone(teamId, facilitatorKey, sprintId, storyId, done);
        await reload();
      } catch (err) {
        setError(errorMessage(err, 'Could not update the story'));
      } finally {
        setSaving(null);
      }
    },
    [teamId, sprintId, facilitatorKey, reload],
  );

  return { detail, error, saving, setDone, reload, dismissError: () => setError(null) };
}
