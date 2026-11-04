'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { TextInput } from '@/components/ui/TextInput';
import { hunterBanner } from '@/lib/storage/hunter-banner-store';

/**
 * Shown only to the Risk Hunter. Once hidden it stays a small lock chip (per tab),
 * so the secret doesn't leak when the player shares their screen.
 */
export function HunterBanner({ code, riskRaised, onSaveRisk }: { code: string; riskRaised: string | null; onSaveRisk: (text: string) => void }) {
  const [expanded, setExpanded] = useState(true);
  const [text, setText] = useState(riskRaised ?? '');

  useEffect(() => {
    if (hunterBanner.isHidden(code)) setExpanded(false);
  }, [code]);

  function hide() {
    hunterBanner.setHidden(code);
    setExpanded(false);
  }

  function save(e: FormEvent) {
    e.preventDefault();
    onSaveRisk(text);
  }

  if (!expanded) {
    return (
      <div className="px-4 pt-4 sm:px-6">
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex cursor-pointer items-center gap-2 rounded border border-gold/60 bg-gold/10 px-4 py-2 font-display text-base font-semibold uppercase tracking-wider whitespace-nowrap text-gold hover:bg-gold/20 focus-visible:outline-2 focus-visible:outline-gold"
        >
          <span aria-hidden>🔒</span> Risk Hunter: tap to view
        </button>
      </div>
    );
  }

  return (
    <section aria-label="Secret Risk Hunter" className="px-4 pt-4 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 rounded border border-l-4 border-gold/40 border-l-gold bg-gold/10 px-4 py-3">
        <span aria-hidden className="flex size-9 items-center justify-center rounded border border-gold/40 bg-ink-950/60">🔒</span>
        <div className="min-w-0 grow basis-[26rem]">
          <p className="flex items-center gap-2 font-display text-xl whitespace-nowrap font-bold uppercase tracking-wide text-gold">
            You are the secret Risk Hunter <Pill tone="gold">Confidential</Pill>
          </p>
          <p className="text-sm text-gray-300">Raise one real risk or edge case before the session ends. Don&apos;t get caught.</p>
          {riskRaised && <p className="mt-1 truncate text-sm text-mint">Saved: “{riskRaised}”</p>}
        </div>
        <form onSubmit={save} className="flex min-w-0 grow basis-[22rem] gap-3">
          <TextInput
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={280}
            placeholder="Log the risk you raised (stays secret until the reveal)"
            aria-label="The risk you raised"
            className="font-mono text-sm"
          />
          <Button type="submit" variant="outline" className="border-gold text-gold" disabled={!text.trim()}>
            Save risk
          </Button>
        </form>
        <button type="button" onClick={hide} className="cursor-pointer text-sm whitespace-nowrap text-gray-300 hover:text-white focus-visible:outline-2 focus-visible:outline-gold">
          Hide
        </button>
      </div>
    </section>
  );
}
