import { Avatar } from '@/components/ui/Avatar';
import { SectionLabel } from '@/components/ui/Panel';
import { nameOf } from '../../shared/retro-meta';
import type { RetroHostProps } from './types';

export function ShoutoutWall({ retro }: RetroHostProps) {
  return (
    <main className="flex flex-1 flex-col gap-6 px-6 py-6 2xl:px-10">
      <SectionLabel>Fighter of the night: shout-outs from the team</SectionLabel>
      {retro.shoutouts.length === 0 ? (
        <p className="py-16 text-center text-2xl text-gray-400">Shout-outs appear here as players send them from their laptops.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {retro.shoutouts.map((s) => (
            <li key={s.id} className="flex animate-[sr-pop_400ms_ease-out] flex-col gap-3 rounded border border-white/10 bg-ink-900/85 p-5">
              <div className="flex items-center gap-3">
                <Avatar name={nameOf(retro, s.fromId)} size="sm" />
                <span aria-hidden className="text-gold">→</span>
                <Avatar name={nameOf(retro, s.toId)} size="sm" tone="gold" />
                <span className="font-display text-lg uppercase tracking-wide text-white">{nameOf(retro, s.toId)}</span>
                <span className="text-base text-gray-400">from {nameOf(retro, s.fromId)}</span>
              </div>
              <p className="text-xl text-gray-100">{s.text}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
