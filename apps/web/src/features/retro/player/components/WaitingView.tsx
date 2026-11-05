import { BossResultCard } from '../../shared/BossResultCard';
import { nameOf, PHASE_TITLES } from '../../shared/retro-meta';
import type { RetroPlayerProps } from './types';

/** Phases the facilitator drives on the big screen: lobby, boss, leaderboard, actions, end. */
export function WaitingView({ retro, me }: RetroPlayerProps) {
  const myRow = retro.leaderboard?.findIndex((r) => r.memberId === me) ?? -1;
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-8 px-4 py-10 text-center sm:px-6">
      <p className="font-display text-2xl uppercase tracking-widest text-gray-300">{PHASE_TITLES[retro.phase]}</p>
      {retro.phase === 'boss' && <BossResultCard boss={retro.boss} size="md" />}
      {retro.phase === 'oracle' && retro.leaderboard && (
        <div className="flex flex-col gap-2">
          <p className="font-display text-5xl font-bold uppercase text-gold">{myRow >= 0 ? `#${myRow + 1}` : 'No points this sprint'}</p>
          {myRow >= 0 && <p className="text-lg text-gray-300">{retro.leaderboard[myRow].total} points · watch the big screen</p>}
          <p className="text-base text-gray-400">A fun team stat, not a performance metric.</p>
        </div>
      )}
      {(retro.phase === 'actions' || retro.phase === 'ended') && (
        <ul className="flex w-full flex-col gap-3 text-left">
          {retro.actions.map((a) => (
            <li key={a.id} className="rounded border border-white/10 bg-ink-900/85 p-4 text-base text-gray-100">
              {a.text}
              {a.ownerId && <span className="ml-2 font-display uppercase text-gold">— {nameOf(retro, a.ownerId)}</span>}
            </li>
          ))}
          {retro.actions.length === 0 && <li className="text-center text-base text-gray-400">The facilitator is picking action items.</li>}
        </ul>
      )}
      {(retro.phase === 'lobby' || retro.phase === 'boss') && <p className="text-lg text-gray-400">Watch the big screen. Voting starts soon.</p>}
      {retro.phase === 'ended' && <p className="text-lg text-gray-300">Thanks for the retro. See you next sprint.</p>}
    </main>
  );
}
