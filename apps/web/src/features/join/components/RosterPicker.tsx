'use client';

import { useState, type FormEvent } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import type { RosterMember } from '@/lib/api';
import { cx } from '@/lib/cx';

interface RosterPickerProps {
  members: RosterMember[];
  adding: boolean;
  error: string | null;
  onDismissError: () => void;
  onAdd: (name: string) => Promise<RosterMember | null>;
  onEnter: (member: RosterMember) => void;
}

/** "Who's stepping into the ring?" - pick your roster name, or add yourself. */
export function RosterPicker({ members, adding, error, onDismissError, onAdd, onEnter }: RosterPickerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const selected = members.find((m) => m.id === selectedId) ?? null;

  async function add(e: FormEvent) {
    e.preventDefault();
    const member = await onAdd(newName.trim());
    if (member) {
      setNewName('');
      setSelectedId(member.id);
    }
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-12">
      <div className="text-center">
        <span className="rounded border border-gold/50 bg-gold/10 px-3 py-1 font-mono text-sm font-bold uppercase tracking-widest text-gold">Step 2 of 2</span>
        <h1 className="mt-4 font-display text-4xl font-bold uppercase tracking-wide text-white sm:text-5xl">Who&apos;s stepping into the ring?</h1>
        <p className="mt-2 text-lg text-gray-400">Pick your name from the team roster. This device will remember you.</p>
      </div>

      <ErrorBanner message={error} onDismiss={onDismissError} />

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4" aria-label="Team roster">
        {members.map((m) => {
          const isSelected = m.id === selectedId;
          return (
            <li key={m.id}>
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedId(m.id)}
                className={cx(
                  'relative flex h-36 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded border bg-ink-850/90 transition-colors',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
                  isSelected ? 'border-2 border-gold shadow-[0_0_24px_rgb(245_183_0/0.25)]' : 'border-white/10 hover:border-white/30',
                )}
              >
                {isSelected && (
                  <span aria-hidden className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-gold text-sm font-bold text-ink-950">
                    ✓
                  </span>
                )}
                <Avatar name={m.name} tone={isSelected ? 'gold' : 'default'} />
                <span className={cx('max-w-full truncate px-2 font-display text-xl font-bold uppercase tracking-wide', isSelected ? 'text-white' : 'text-gray-200')}>{m.name}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <form onSubmit={add} className="flex items-center gap-3 rounded border border-white/10 bg-ink-850/90 p-2 pl-4">
        <label htmlFor="add-yourself" className="sr-only">
          Not on the roster? Type your name
        </label>
        <input
          id="add-yourself"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          maxLength={40}
          placeholder="Not on the roster? Type your name"
          className="h-10 min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-gray-500 focus:outline-none"
        />
        <Button type="submit" variant="outline" size="sm" disabled={adding || !newName.trim()}>
          Add me
        </Button>
      </form>

      <Button size="xl" disabled={!selected} onClick={() => selected && onEnter(selected)} className="w-full">
        <span className="truncate">{selected ? `Enter the room as ${selected.name}` : 'Pick your name'}</span>
        <span aria-hidden>→</span>
      </Button>
      <p className="text-center text-sm text-gray-500">Names already in the room can&apos;t be picked from a second device.</p>
    </main>
  );
}
