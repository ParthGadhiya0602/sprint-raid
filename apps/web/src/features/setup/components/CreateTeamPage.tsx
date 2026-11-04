'use client';

import type { ScaleId } from '@sprint-raid/game';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Panel } from '@/components/ui/Panel';
import { TextInput } from '@/components/ui/TextInput';
import { TopBar } from '@/components/ui/TopBar';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { facilitatorKeys } from '@/lib/storage/facilitator-key-store';
import { ScaleToggle } from './ScaleToggle';

export function CreateTeamPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [scaleId, setScaleId] = useState<ScaleId>('fibonacci');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { teamId, facilitatorKey } = await api.teams.create(name.trim(), scaleId);
      facilitatorKeys.set(teamId, facilitatorKey);
      router.push(`/t/${teamId}#key=${encodeURIComponent(facilitatorKey)}`);
    } catch (err) {
      setError(errorMessage(err, 'Could not create the team'));
      setBusy(false);
    }
  }

  return (
    <>
      <TopBar>
        <Link href="/join" className="font-display text-base uppercase tracking-wider whitespace-nowrap text-gray-300 hover:text-gold">
          Have a room code? Join
        </Link>
      </TopBar>
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-16">
        <div className="text-center">
          <p className="font-mono text-sm font-bold uppercase tracking-widest text-gold">Facilitator</p>
          <h1 className="mt-2 font-display text-5xl font-bold uppercase tracking-wide text-white">Set up your fight card</h1>
          <p className="mt-3 text-lg text-gray-400">Create a team, add the roster and stories, then ring the bell.</p>
        </div>
        <Panel>
          <form onSubmit={submit} className="flex flex-col gap-5">
            <label className="flex flex-col gap-2">
              <span className="text-base text-gray-300">Team name</span>
              <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Team Orion" maxLength={80} required autoFocus />
            </label>
            <div className="flex flex-col gap-2">
              <span className="text-base text-gray-300">Scale</span>
              <ScaleToggle value={scaleId} onChange={setScaleId} />
            </div>
            <ErrorBanner message={error} onDismiss={() => setError(null)} />
            <Button type="submit" size="lg" disabled={busy || !name.trim()}>
              {busy ? 'Creating...' : 'Create team'}
            </Button>
          </form>
        </Panel>
      </main>
    </>
  );
}
