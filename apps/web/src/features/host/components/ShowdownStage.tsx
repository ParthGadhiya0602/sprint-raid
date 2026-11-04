import { SHOWDOWN_SECONDS, type PublicRoomView } from '@sprint-raid/game';
import { Avatar } from '@/components/ui/Avatar';
import { RoomQueries } from '@/lib/game/room-queries';
import { cx } from '@/lib/cx';
import { ShowdownTimer } from './ShowdownTimer';

function FighterPanel({ name, vote, corner, onMic, unit }: { name: string; vote: string; corner: 'red' | 'blue'; onMic: boolean; unit: string }) {
  const red = corner === 'red';
  return (
    <div
      className={cx(
        'flex min-w-0 flex-col gap-6 rounded border-2 p-6 2xl:p-10',
        red ? 'border-ring-red-bright bg-gradient-to-b from-ring-red/20 to-ink-900/90' : 'border-ring-blue-bright bg-gradient-to-b from-ring-blue/20 to-ink-900/90',
        onMic && (red ? 'shadow-[0_0_40px_rgb(220_38_38/0.4)]' : 'shadow-[0_0_40px_rgb(37_99_235/0.4)]'),
        !onMic && 'opacity-80',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className={cx('-skew-x-6 rounded px-4 py-1 font-display text-base font-bold uppercase tracking-widest whitespace-nowrap text-white', red ? 'bg-ring-red' : 'bg-ring-blue')}>
          {red ? 'Red corner' : 'Blue corner'}
        </span>
        <span
          className={cx(
            'flex items-center gap-2 rounded border px-3 py-1 font-display text-base font-bold uppercase tracking-wider whitespace-nowrap',
            onMic ? (red ? 'border-ring-red-bright text-white' : 'border-ring-blue-bright text-white') : 'border-white/20 text-gray-400',
          )}
        >
          {onMic && <span aria-hidden className={cx('animate-live size-2 rounded-full', red ? 'bg-ring-red-bright' : 'bg-ring-blue-bright')} />}
          {onMic ? 'On the mic' : 'Waiting'}
        </span>
      </div>
      <div className="flex min-w-0 items-center gap-5">
        <Avatar name={name} tone={corner} size="lg" className="2xl:size-28 2xl:text-5xl" />
        <p className="min-w-0 truncate font-display text-5xl font-bold uppercase text-white 2xl:text-7xl">{name}</p>
      </div>
      <div className="flex items-baseline justify-between rounded border border-white/10 bg-ink-950/70 px-5 py-4">
        <span className="font-display text-lg uppercase tracking-wider text-gray-300">Vote</span>
        <span className={cx('font-display text-5xl font-bold 2xl:text-6xl', red ? 'text-ring-red-light' : 'text-ring-blue-light')}>
          {vote}
          <span className="ml-2 font-mono text-base text-gray-400">{unit}</span>
        </span>
      </div>
      <p className={cx('mt-auto text-center font-display text-base uppercase tracking-wider', red ? 'text-ring-red-light' : 'text-ring-blue-light')}>
        {onMic ? `Defending ${vote} ${unit}` : `${SHOWDOWN_SECONDS}s rebuttal on deck`}
      </p>
    </div>
  );
}

/** Tale of the tape: blue corner left, red corner right, ring timer in the middle. */
export function ShowdownStage({ room }: { room: PublicRoomView }) {
  const showdown = room.showdown;
  if (!showdown) return null;
  const q = new RoomQueries(room);
  const votes = room.votes ?? {};
  const unit = room.scaleId === 'tshirt' ? '' : 'pts';
  const redSpeaking = showdown.speaker === 'high';
  return (
    <div className="grid flex-1 items-stretch gap-6 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] 2xl:gap-10">
      <FighterPanel name={q.name(showdown.low)} vote={votes[showdown.low] ?? '?'} corner="blue" onMic={!redSpeaking} unit={unit} />
      <div className="flex flex-col items-center justify-center gap-5">
        <span className="font-display text-6xl font-bold text-gold italic 2xl:text-8xl">VS</span>
        <ShowdownTimer endsAt={showdown.endsAt} className="size-52 2xl:size-80" />
        <span
          className={cx(
            'flex items-center gap-2 rounded-full border px-4 py-1.5 font-display text-base font-bold uppercase tracking-wider whitespace-nowrap text-white',
            redSpeaking ? 'border-ring-red-bright bg-ring-red/20' : 'border-ring-blue-bright bg-ring-blue/20',
          )}
        >
          <span aria-hidden className={cx('animate-live size-2 rounded-full', redSpeaking ? 'bg-ring-red-bright' : 'bg-ring-blue-bright')} />
          {redSpeaking ? 'Red corner speaking' : 'Blue corner speaking'}
        </span>
        <span className="font-display text-base uppercase tracking-widest whitespace-nowrap text-gray-400">
          Turn {redSpeaking ? 1 : 2} of 2 — {SHOWDOWN_SECONDS}s each
        </span>
      </div>
      <FighterPanel name={q.name(showdown.high)} vote={votes[showdown.high] ?? '?'} corner="red" onMic={redSpeaking} unit={unit} />
    </div>
  );
}
