import { Button } from '@/components/ui/Button';
import { RoomQueries } from '@/lib/game/room-queries';
import { FacilitatorControls } from './FacilitatorControls';
import { StoryBar } from './StoryBar';
import type { HostPhaseProps } from './types';

export function HostAgreed({ room, actions }: HostPhaseProps) {
  const q = new RoomQueries(room);
  const unit = room.scaleId === 'tshirt' ? '' : 'points';
  return (
    <>
      <main className="flex flex-1 flex-col gap-6 px-6 py-6 2xl:gap-10 2xl:px-10 2xl:py-10">
        <StoryBar room={room} />
        <section className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="font-display text-2xl uppercase tracking-widest text-gray-300">{room.parked ? 'Decision' : 'Judges’ decision'}</p>
          {room.parked ? (
            <p className="font-display text-9xl font-bold uppercase text-gray-300">Parked</p>
          ) : (
            <p className="flex items-baseline gap-6 font-display font-bold uppercase">
              <span className="text-5xl text-white">Agreed</span>
              <span className="text-[10rem] leading-none text-gold drop-shadow-[0_0_40px_rgb(245_183_0/0.4)]">{room.agreedPoints}</span>
              <span className="text-5xl text-white">{unit}</span>
            </p>
          )}
        </section>
      </main>
      <FacilitatorControls status={q.hasNextStory ? `Up next: bout ${room.storyIdx + 2} of ${room.stories.length}` : 'That was the last story'}>
        <Button size="lg" variant="ghost" onClick={() => actions.act({ type: 'endSession', riskWasReal: false })}>
          End session
        </Button>
        <Button size="lg" variant={q.hasNextStory ? 'outline' : 'gold'} onClick={() => actions.act({ type: 'openHunterGuess' })}>
          Finish — Risk Hunter guesses
        </Button>
        {q.hasNextStory && (
          <Button size="lg" onClick={() => actions.act({ type: 'startStory', storyIdx: room.storyIdx + 1 })}>
            Next story
          </Button>
        )}
      </FacilitatorControls>
    </>
  );
}
