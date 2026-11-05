import { Panel } from '@/components/ui/Panel';
import { ScorecardPicker } from '@/features/player/components/ScorecardPicker';
import type { RetroPlayerProps } from './types';

export function HindsightVoteView({ retro, actions }: RetroPlayerProps) {
  const story = retro.stories[retro.storyIdx];
  if (!story) {
    return <p className="p-10 text-center text-lg text-gray-300">All stories scored. Waiting for the leaderboard…</p>;
  }
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <Panel>
        <p className="font-display text-base uppercase tracking-widest text-gray-400">
          Story {retro.storyIdx + 1} of {retro.stories.length} · groomed at {story.agreedPoints ?? '–'}
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-white">
          {story.key && <span className="mr-3 font-mono text-gold">{story.key}</span>}
          {story.title}
        </h1>
        <p className="mt-3 text-lg text-gray-300">Knowing what we know now, what was it really?</p>
      </Panel>
      {retro.hindsightRevealed ? (
        <p className="text-center text-lg text-gray-300">Votes revealed. The facilitator is confirming the value.</p>
      ) : (
        <>
          <ScorecardPicker scaleId={retro.scaleId} myVote={retro.myVote} onVote={actions.hindsightVote} />
          <p className="text-center text-base text-gray-400">Change your vote any time before the reveal. Nobody sees it until then.</p>
        </>
      )}
    </main>
  );
}
