'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { TopBar } from '@/components/ui/TopBar';

const CODE_LENGTH = 6;

export function JoinCodePage() {
  const router = useRouter();
  const [code, setCode] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    if (code.length === CODE_LENGTH) router.push(`/s/${code}`);
  }

  return (
    <>
      <TopBar />
      <main className="mx-auto flex max-w-lg flex-col gap-6 px-4 py-20 text-center">
        <div>
          <p className="font-mono text-sm font-bold uppercase tracking-widest text-gold">Step 1 of 2</p>
          <h1 className="mt-2 font-display text-5xl font-bold uppercase tracking-wide text-white">Enter the arena</h1>
          <p className="mt-3 text-lg text-gray-400">Type the room code from the big screen.</p>
        </div>
        <Panel>
          <form onSubmit={submit} className="flex flex-col gap-5">
            <label htmlFor="room-code" className="sr-only">
              Room code
            </label>
            <input
              id="room-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH))}
              placeholder="K7PQ2M"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              autoFocus
              className="h-20 w-full rounded border border-white/15 bg-ink-950/80 text-center font-mono text-5xl font-bold tracking-[0.3em] text-gold uppercase placeholder:text-gray-700 focus:border-gold focus:outline-none"
            />
            <Button type="submit" size="lg" disabled={code.length !== CODE_LENGTH}>
              Join room
            </Button>
          </form>
        </Panel>
      </main>
    </>
  );
}
