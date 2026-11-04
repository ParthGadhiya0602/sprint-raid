import { Button } from '@/components/ui/Button';
import { SectionLabel } from '@/components/ui/Panel';
import { RoomQueries } from '@/lib/game/room-queries';
import { JudgesPanel } from './JudgesPanel';
import { ScorecardPicker } from './ScorecardPicker';
import { StoryPanel } from './StoryPanel';
import type { PlayerPhaseProps } from './types';

export function VotingView({ room, me, actions }: PlayerPhaseProps) {
  const unit = room.scaleId === 'tshirt' ? '' : ' SP';
  return (
    <>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        {room.round > 1 && <p className="font-display text-lg uppercase tracking-wider text-gold">Re-vote - round {room.round}</p>}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <StoryPanel story={new RoomQueries(room).story} scaleId={room.scaleId} />
          <JudgesPanel room={room} me={me} />
        </div>
        <section aria-label="Vote" className="border-t border-white/10 pt-4">
          <div className="flex items-center justify-between gap-4">
            <SectionLabel>
              Your scorecard <span className="hidden font-mono text-gray-400 normal-case sm:inline">· click a card to vote</span>
            </SectionLabel>
            {room.myVote && (
              <p className="font-mono text-base font-bold uppercase whitespace-nowrap text-gold">
                Voted: <span className="text-white">{room.myVote}{unit}</span>
              </p>
            )}
          </div>
          <ScorecardPicker scaleId={room.scaleId} myVote={room.myVote} onVote={actions.vote} />
        </section>
      </main>
      <footer className="sticky bottom-0 border-t border-white/10 bg-ink-950/90 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <p className="text-sm text-gray-400">ⓘ You can change your vote until the facilitator reveals.</p>
          <div className="flex items-center gap-4">
            <span className="rounded border border-white/10 bg-ink-850 px-3 py-1.5 font-mono text-sm font-bold uppercase whitespace-nowrap text-gray-300">
              Your vote: <span className="text-gold">{room.myVote ?? '-'}</span>
            </span>
            <Button variant="ghost" size="sm" onClick={actions.clearVote} disabled={!room.myVote}>
              Clear vote
            </Button>
          </div>
        </div>
      </footer>
    </>
  );
}
