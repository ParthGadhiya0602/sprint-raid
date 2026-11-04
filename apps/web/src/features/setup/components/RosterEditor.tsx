'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Panel } from '@/components/ui/Panel';
import { TextInput } from '@/components/ui/TextInput';
import type { useRoster } from '../hooks/use-roster';

export function RosterEditor({ roster }: { roster: ReturnType<typeof useRoster> }) {
  const [name, setName] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await roster.add(name.trim())) setName('');
  }

  return (
    <Panel title="2. Roster" aside={roster.members && <span className="font-mono text-sm text-gray-400">{roster.members.length} judges</span>}>
      {/* Removing names needs a server endpoint; week 1 is add-only. */}
      <ul className="mb-4 flex flex-wrap gap-3" aria-label="Team roster">
        {roster.members?.map((m) => (
          <li key={m.id} className="rounded border border-white/15 bg-ink-800 px-4 py-2 font-display text-base font-semibold uppercase tracking-wider whitespace-nowrap text-white">
            {m.name}
          </li>
        ))}
        {roster.members?.length === 0 && <li className="text-base text-gray-400">No names yet. Add everyone who will vote.</li>}
        {!roster.members && !roster.error && <li className="text-base text-gray-400">Loading roster...</li>}
      </ul>
      <form onSubmit={submit} className="flex gap-3">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Add name" maxLength={40} aria-label="Add a name to the roster" />
        <Button type="submit" variant="outline" className="border-gold text-gold" disabled={roster.adding || !name.trim()}>
          Add
        </Button>
      </form>
      <ErrorBanner message={roster.error} onDismiss={roster.dismissError} className="mt-4" />
    </Panel>
  );
}
