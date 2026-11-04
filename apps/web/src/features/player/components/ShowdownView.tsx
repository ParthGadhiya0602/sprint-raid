import { SHOWDOWN_SECONDS } from '@sprint-raid/game';
import { Avatar } from '@/components/ui/Avatar';
import { Pill } from '@/components/ui/Pill';
import { TimerRing } from '@/components/ui/TimerRing';
import { useCountdown } from '@/lib/hooks/use-countdown';
import { RoomQueries } from '@/lib/game/room-queries';
import { cx } from '@/lib/cx';
import { RevealedScorecards } from './RevealedScorecards';
import type { PlayerPhaseProps } from './types';

function Fighter({ name, vote, corner, status, isMe }: { name: string; vote: string; corner: 'red' | 'blue'; status: 'mic' | 'next' | 'done'; isMe: boolean }) {
  const red = corner === 'red';
  return (
    <div
      className={cx(
        'flex items-center gap-4 rounded border-2 p-5',
        red ? 'border-ring-red-bright bg-ring-red/15' : 'border-ring-blue-bright bg-ring-blue/15',
        status === 'mic' && (red ? 'shadow-[0_0_30px_rgb(220_38_38/0.35)]' : 'shadow-[0_0_30px_rgb(37_99_235/0.35)]'),
      )}
    >
      <Avatar name={name} tone={corner} size="md" className="rounded" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate font-display text-2xl font-bold uppercase text-white">
          {name} {isMe && <Pill tone="solidGold">You</Pill>}
        </p>
        <p className={cx('font-mono text-base', red ? 'text-ring-red-light' : 'text-ring-blue-light')}>Defending {vote}</p>
      </div>
      <span className={cx('rounded px-3 py-1 font-display text-base font-bold uppercase tracking-wider whitespace-nowrap text-white', red ? 'bg-ring-red' : 'bg-ring-blue')}>
        {status === 'mic' ? 'On the mic' : status === 'next' ? 'Up next' : 'Done'}
      </span>
    </div>
  );
}

export function ShowdownView({ room, me }: PlayerPhaseProps) {
  const showdown = room.showdown;
  const seconds = useCountdown(showdown?.endsAt ?? null);
  if (!showdown) return null;
  const q = new RoomQueries(room);
  const votes = room.votes ?? {};
  const speakerId = showdown.speaker === 'high' ? showdown.high : showdown.low;
  const otherId = showdown.speaker === 'high' ? showdown.low : showdown.high;
  const speakerCorner = showdown.speaker === 'high' ? 'red' : 'blue';
  const otherCorner = speakerCorner === 'red' ? 'blue' : 'red';
  return (
    <>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <RevealedScorecards room={room} me={me} />
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white">Outlier showdown</h1>
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.3fr)_auto_minmax(0,1fr)]">
          <Fighter name={q.name(speakerId)} vote={votes[speakerId] ?? '?'} corner={speakerCorner} status="mic" isMe={speakerId === me} />
          <TimerRing seconds={seconds} total={SHOWDOWN_SECONDS} className="mx-auto size-44" />
          <Fighter name={q.name(otherId)} vote={votes[otherId] ?? '?'} corner={otherCorner} status={showdown.speaker === 'high' ? 'next' : 'done'} isMe={otherId === me} />
        </div>
        {/* TODO(week2): reactions - the server has no reactions event yet. */}
      </main>
      <footer className="border-t border-white/10 px-4 py-4 text-right text-base text-gray-400 sm:px-6">Re-vote opens when the showdown ends</footer>
    </>
  );
}
