import { Button } from '@/components/ui/Button';
import { FacilitatorControls } from './FacilitatorControls';
import { ScorecardsRow } from './ScorecardsRow';
import { StoryBar, StoryBarAside } from './StoryBar';
import type { HostPhaseProps } from './types';

export function HostVoting({ room, actions }: HostPhaseProps) {
  const voted = room.votedIds.length;
  return (
    <>
      <main className="flex flex-1 flex-col gap-6 px-6 py-6 2xl:gap-10 2xl:px-10 2xl:py-10">
        <StoryBar room={room} showDescription aside={<StoryBarAside label="Round" value={room.round > 1 ? `Re-vote ${room.round}` : 'Judging'} />} />
        {/* Values are never on screen while voting; the server sends votes: null anyway. */}
        <ScorecardsRow players={room.players} scaleId={room.scaleId} votes={null} votedIds={room.votedIds} />
      </main>
      <FacilitatorControls
        status={
          <span>
            <span className="font-mono font-bold text-gold">{voted}</span> of {room.players.length} judges locked in
          </span>
        }
      >
        <Button size="lg" onClick={() => actions.act({ type: 'reveal' })}>
          Reveal
        </Button>
      </FacilitatorControls>
    </>
  );
}
