import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import type { RetroHostProps } from './types';

/** Opens every retro by checking whether last retro's actions happened. */
export function PrevActionsReview({ retro, actions }: RetroHostProps) {
  const reviewed = retro.prevActions.filter((a) => a.done !== null).length;
  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-6 px-6 py-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <Panel title="Did last retro’s actions happen?" aside={retro.prevActions.length > 0 && <span className="font-mono text-base text-gray-300">{reviewed}/{retro.prevActions.length} checked</span>}>
        {retro.prevActions.length === 0 ? (
          <p className="text-lg text-gray-400">No actions from a previous retro. This is a fresh start.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {retro.prevActions.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded border border-white/10 bg-ink-950/60 p-4">
                <p className="min-w-0 flex-1 text-lg text-gray-100">
                  {a.text}
                  {a.ownerName && <span className="ml-2 font-display uppercase text-gold">— {a.ownerName}</span>}
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant={a.done === true ? 'mint' : 'outline'} onClick={() => actions.act({ type: 'prevActionDone', actionId: a.id, done: true })}>Done</Button>
                  <Button size="sm" variant={a.done === false ? 'red' : 'outline'} onClick={() => actions.act({ type: 'prevActionDone', actionId: a.id, done: false })}>Not done</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title={`In the room (${retro.players.filter((p) => p.connected).length})`}>
        <ul className="flex flex-wrap gap-3">
          {retro.players.map((p) => (
            <li key={p.memberId} className="flex items-center gap-2 rounded border border-white/10 px-3 py-2 text-base text-gray-100">
              <Avatar name={p.name} size="sm" tone={p.connected ? 'gold' : 'default'} />
              {p.name}
            </li>
          ))}
          {retro.players.length === 0 && <li className="text-base text-gray-400">Waiting for the team to join with the room code.</li>}
        </ul>
      </Panel>
    </main>
  );
}
