'use client';

import { useEffect, useState } from 'react';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Panel } from '@/components/ui/Panel';
import { errorMessage } from '@/lib/errors';

export function FacilitatorLinkPanel({ teamId, facilitatorKey }: { teamId: string; facilitatorKey: string }) {
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setOrigin(window.location.origin), []);

  const link = `${origin}/t/${teamId}#key=${encodeURIComponent(facilitatorKey)}`;
  const masked = `${origin.replace(/^https?:\/\//, '')}/t/${teamId.slice(0, 8)}…#key=••••••`;

  async function copy() {
    setError(null);
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError(errorMessage(err, 'Could not copy - your browser blocked clipboard access'));
    }
  }

  return (
    <Panel title="Facilitator link">
      <div className="flex gap-3">
        <code className="flex h-11 min-w-0 flex-1 items-center truncate rounded border border-white/15 bg-ink-950/80 px-4 font-mono text-base text-gray-100">{masked}</code>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy facilitator link"
          className="flex h-11 shrink-0 cursor-pointer items-center rounded border border-white/15 px-4 font-display text-base uppercase tracking-wider whitespace-nowrap text-gray-200 hover:border-gold hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="mt-4 text-base text-gold">Keep this link private - it controls the session.</p>
      <ErrorBanner message={error} onDismiss={() => setError(null)} className="mt-4" />
    </Panel>
  );
}
