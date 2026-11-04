'use client';

import { useEffect, useState } from 'react';
import { api, type Team } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

export function useTeam(teamId: string) {
  const [team, setTeam] = useState<Team | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    api.teams
      .get(teamId)
      .then((t) => live && setTeam(t))
      .catch((err: unknown) => live && setError(errorMessage(err, 'Could not load the team')));
    return () => {
      live = false;
    };
  }, [teamId]);
  return { team, error };
}
