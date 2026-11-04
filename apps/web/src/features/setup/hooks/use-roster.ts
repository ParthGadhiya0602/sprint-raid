'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, type RosterMember } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** The team roster: load once, add names. Used by setup and by the player name picker. */
export function useRoster(teamId: string | null) {
  const [members, setMembers] = useState<RosterMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!teamId) return;
    let live = true;
    api.roster
      .list(teamId)
      .then((list) => live && setMembers(list))
      .catch((err: unknown) => live && setError(errorMessage(err, 'Could not load the roster')));
    return () => {
      live = false;
    };
  }, [teamId]);

  /** Returns the added (or existing) member, or null when it failed (the error is set). */
  const add = useCallback(
    async (name: string): Promise<RosterMember | null> => {
      if (!teamId) return null;
      setAdding(true);
      setError(null);
      try {
        const member = await api.roster.add(teamId, name);
        setMembers((list) => (list?.some((m) => m.id === member.id) ? list : [...(list ?? []), member]));
        return member;
      } catch (err) {
        setError(errorMessage(err, 'Could not add that name'));
        return null;
      } finally {
        setAdding(false);
      }
    },
    [teamId],
  );

  const dismissError = useCallback(() => setError(null), []);

  return { members, error, adding, add, dismissError };
}
