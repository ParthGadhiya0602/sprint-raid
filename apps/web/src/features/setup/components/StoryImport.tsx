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
const ARROW =
  'size-9 cursor-pointer rounded text-lg text-gray-300 hover:text-gold focus-visible:outline-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-30';

export function StoryImport({ stories, onExport }: { stories: ReturnType<typeof useStories>; onExport?: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [moving, setMoving] = useState<number | null>(null);
  const [target, setTarget] = useState<number | null>(null);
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
  const shown = showAll ? list : list.slice(0, VISIBLE_STORIES);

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

      {list.length > 1 && <p className="mt-4 text-base text-gray-400">Drag a story, or use its arrows, to set the grooming order.</p>}
      <ol className="mt-3 flex flex-col gap-1" aria-label="Stories in grooming order">
        {shown.map((s, i) => (
          <li
            key={s.id}
            draggable={!stories.reordering}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', s.id);
              setMoving(i);
            }}
            onDragOver={(e) => {
              if (moving === null) return;
              e.preventDefault();
              setTarget(i);
            }}
            onDrop={(e) => {
              if (moving === null) return;
              e.preventDefault();
              void stories.move(moving, i);
            }}
            onDragEnd={() => {
              setMoving(null);
              setTarget(null);
            }}
            className={cx('flex cursor-grab items-center gap-3 rounded border px-2 py-1 text-base', moving !== null && target === i ? 'border-gold' : 'border-transparent hover:bg-white/5', moving === i && 'opacity-50')}
          >
            <span aria-hidden className="text-gray-500">⠿</span>
            {s.key && <span className="shrink-0 font-mono font-bold text-gold">{s.key}</span>}
            <span className="min-w-0 flex-1 truncate text-gray-100">{s.title}</span>
            {s.source === 'jira' && <Pill tone="blue">Jira</Pill>}
            {s.agreedPoints && <span className="shrink-0 font-mono text-gray-300">{s.agreedPoints} SP</span>}
            <span className="flex shrink-0">
              <button type="button" className={ARROW} aria-label={`Move ${s.key ?? s.title} up`} disabled={stories.reordering || i === 0} onClick={() => void stories.move(i, i - 1)}>↑</button>
              <button type="button" className={ARROW} aria-label={`Move ${s.key ?? s.title} down`} disabled={stories.reordering || i === list.length - 1} onClick={() => void stories.move(i, i + 1)}>↓</button>
            </span>
          </li>
        ))}
        {stories.stories?.length === 0 && <li className="text-base text-gray-400">No stories yet.</li>}
      </ol>
      {list.length > VISIBLE_STORIES && (
        <Button size="sm" variant="ghost" className="mt-2" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show less' : `Show all ${list.length} stories`}
        </Button>
      )}
    </Panel>
  );
}
