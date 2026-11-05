'use client';

import { useRef, useState, type DragEvent } from 'react';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Pill } from '@/components/ui/Pill';
import { cx } from '@/lib/cx';
import { errorMessage } from '@/lib/errors';
import type { useStories } from '../hooks/use-stories';

const VISIBLE_STORIES = 6;

export function StoryImport({ stories, onExport }: { stories: ReturnType<typeof useStories>; onExport?: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { lastImport } = stories;

  async function readFile(file: File | undefined) {
    if (!file) return;
    try {
      await stories.importCsv(await file.text());
    } catch (err) {
      stories.setError(errorMessage(err, 'Could not read that file'));
    } finally {
      if (input.current) input.current.value = '';
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void readFile(e.dataTransfer.files[0]);
  }

  const list = stories.stories ?? [];

  return (
    <Panel
      title="3. Stories"
      aside={onExport && <Button size="sm" variant="outline" onClick={onExport} title="key, title, points for every agreed story">Export CSV</Button>}
    >
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        disabled={stories.importing}
        className={cx(
          'w-full cursor-pointer rounded border border-dashed px-4 py-6 text-base transition-colors focus-visible:outline-2 focus-visible:outline-gold',
          dragging ? 'border-gold bg-gold/10 text-gold' : 'border-white/25 text-gray-300 hover:border-gold/60',
        )}
      >
        {stories.importing ? 'Importing...' : 'Drop a CSV with key, title, description - or click to browse'}
      </button>
      <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" tabIndex={-1} aria-label="Choose a CSV file" onChange={(e) => void readFile(e.target.files?.[0])} />

      {lastImport && (
        <div className="mt-4 flex flex-col gap-1 border-b border-white/10 pb-4 text-base sm:flex-row sm:justify-between sm:gap-4" aria-live="polite">
          <p className="text-mint">✓ {lastImport.imported} {lastImport.imported === 1 ? 'story' : 'stories'} imported</p>
          {lastImport.errors.length > 0 && (
            <ul className="text-gold sm:text-right">
              {lastImport.errors.map((e) => (
                <li key={`${e.row}-${e.message}`}>Row skipped: {e.message}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ErrorBanner message={stories.error} onDismiss={stories.dismissError} className="mt-4" />

      <ul className="mt-4 flex flex-col gap-3" aria-label="Imported stories">
        {list.slice(0, VISIBLE_STORIES).map((s) => (
          <li key={s.id} className="flex items-center gap-3 text-base">
            {s.key && <span className="shrink-0 font-mono font-bold text-gold">{s.key}</span>}
            <span className="min-w-0 flex-1 truncate text-gray-100">{s.title}</span>
            {s.source === 'jira' && <Pill tone="blue">Jira</Pill>}
            {s.agreedPoints && <span className="shrink-0 font-mono text-gray-300">{s.agreedPoints} SP</span>}
          </li>
        ))}
        {list.length > VISIBLE_STORIES && <li className="text-base text-gray-400">+ {list.length - VISIBLE_STORIES} more</li>}
        {stories.stories?.length === 0 && <li className="text-base text-gray-400">No stories yet.</li>}
      </ul>
    </Panel>
  );
}
