'use client';

import type { StoryRef } from '@sprint-raid/game';
import { useCallback, useEffect, useState } from 'react';
import { api, type ImportResult } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** The team's stories (facilitator only) and CSV import. */
export function useStories(teamId: string, facilitatorKey: string | null) {
  const [stories, setStories] = useState<StoryRef[] | null>(null);
  const [lastImport, setLastImport] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const reload = useCallback(async () => {
    if (!facilitatorKey) return;
    try {
      setStories(await api.stories.list(teamId, facilitatorKey));
    } catch (err) {
      setError(errorMessage(err, 'Could not load the stories'));
    }
  }, [teamId, facilitatorKey]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const importCsv = useCallback(
    async (csv: string) => {
      if (!facilitatorKey) return;
      setImporting(true);
      setError(null);
      try {
        setLastImport(await api.stories.importCsv(teamId, facilitatorKey, csv));
        await reload();
      } catch (err) {
        setError(errorMessage(err, 'Import failed'));
      } finally {
        setImporting(false);
      }
    },
    [teamId, facilitatorKey, reload],
  );

  const dismissError = useCallback(() => setError(null), []);

  return { stories, lastImport, error, importing, importCsv, dismissError, setError };
}
