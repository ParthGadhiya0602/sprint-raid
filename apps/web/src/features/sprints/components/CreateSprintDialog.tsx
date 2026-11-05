'use client';

import type { StoryRef } from '@sprint-raid/game';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { TextInput } from '@/components/ui/TextInput';
import type { NewManualSprint } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

const DAY_MS = 24 * 60 * 60 * 1000;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

interface Props {
  open: boolean;
  onClose: () => void;
  stories: StoryRef[];
  onCreate: (sprint: NewManualSprint) => Promise<void>;
}

/** Manual sprint from groomed (estimated) stories. Jira sprints come from the extension panel on the board. */
export function CreateSprintDialog({ open, onClose, stories, onCreate }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const estimated = stories.filter((s) => s.agreedPoints);
  const [name, setName] = useState('');
  const [startsAt, setStartsAt] = useState(() => isoDay(new Date()));
  const [endsAt, setEndsAt] = useState(() => isoDay(new Date(Date.now() + 14 * DAY_MS)));
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  function toggle(id: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onCreate({ name, startsAt, endsAt, storyIds: [...picked] });
      setName('');
      setPicked(new Set());
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not create the sprint'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="create-sprint-title"
      className="m-auto w-[min(640px,calc(100vw-2rem))] rounded border border-white/15 border-t-4 border-t-gold bg-ink-900 p-0 text-gray-100 backdrop:bg-black/70"
    >
      <form onSubmit={submit} className="flex max-h-[85vh] flex-col gap-5 p-6">
        <h2 id="create-sprint-title" className="font-display text-2xl font-bold uppercase tracking-wider text-white">New sprint</h2>
        <p className="text-base text-gray-400">From groomed stories. Jira sprints are created from the Sprint Raid panel on your Jira board.</p>

        <label className="flex flex-col gap-2 text-base text-gray-300">
          Sprint name
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Sprint 42" maxLength={120} required />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2 text-base text-gray-300">
            Starts
            <TextInput type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
          </label>
          <label className="flex flex-col gap-2 text-base text-gray-300">
            Ends
            <TextInput type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} required />
          </label>
        </div>

        <fieldset className="flex min-h-0 flex-col gap-2">
          <legend className="mb-2 text-base text-gray-300">Stories ({picked.size} picked)</legend>
          {estimated.length === 0 ? (
            <p className="text-base text-gray-400">No estimated stories yet. Groom some first, or send a sprint from Jira.</p>
          ) : (
            <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto pr-1">
              {estimated.map((s) => (
                <li key={s.id}>
                  <label className="flex cursor-pointer items-center gap-3 rounded px-2 py-2 text-base hover:bg-white/5">
                    <input type="checkbox" className="size-4 accent-gold" checked={picked.has(s.id)} onChange={() => toggle(s.id)} />
                    {s.key && <span className="shrink-0 font-mono font-bold text-gold">{s.key}</span>}
                    <span className="min-w-0 flex-1 truncate">{s.title}</span>
                    <span className="shrink-0 font-mono text-gray-300">{s.agreedPoints} SP</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </fieldset>

        <ErrorBanner message={error} onDismiss={() => setError(null)} />
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving || picked.size === 0 || !name.trim()}>
            {saving ? 'Creating...' : 'Create sprint'}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
