import { MAX_SHOWDOWNS, SHOWDOWN_SECONDS } from '@sprint-raid/game';
import { Button } from '@/components/ui/Button';
import { RoomQueries } from '@/lib/game/room-queries';
import { FacilitatorControls } from './FacilitatorControls';
import { ShowdownStage } from './ShowdownStage';
import { StoryBar, StoryBarAside } from './StoryBar';
import type { HostPhaseProps } from './types';

export function HostShowdown({ room, actions }: HostPhaseProps) {
  const showdown = room.showdown;
  if (!showdown) return null;
  const redSpeaking = showdown.speaker === 'high';
  const next = redSpeaking ? (
    <>
      Next: <span className="text-ring-blue-light">Blue corner ({new RoomQueries(room).name(showdown.low)})</span> — {SHOWDOWN_SECONDS}s
    </>
  ) : (
    'Next: re-vote'
  );
  return (
    <>
      <main className="flex flex-1 flex-col gap-5 px-6 py-5 2xl:gap-8 2xl:px-10 2xl:py-8">
        <StoryBar room={room} aside={<StoryBarAside label="Round" value={`Showdown ${room.showdownsUsed + 1} of ${MAX_SHOWDOWNS}`} />} />
        <ShowdownStage room={room} />
        {/* TODO(week2): reactions - the server has no reactions event yet. */}
      </main>
      <FacilitatorControls status={next}>
        <Button size="lg" variant="outline" onClick={() => actions.act({ type: 'nextSpeaker' })}>
          {redSpeaking ? 'Skip to next fighter' : 'Skip to re-vote'}
        </Button>
        <Button size="lg" variant="outline" onClick={() => actions.act({ type: 'endShowdown' })}>
          End showdown
        </Button>
      </FacilitatorControls>
    </>
  );
}
