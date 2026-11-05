import type { PublicRetroView, RetroColumn, RetroPhase } from '@sprint-raid/game';

export const COLUMNS: { key: RetroColumn; title: string; accent: string; text: string }[] = [
  { key: 'well', title: 'Went well', accent: 'border-t-mint', text: 'text-mint' },
  { key: 'notWell', title: "Didn't go well", accent: 'border-t-ring-red-bright', text: 'text-ring-red-light' },
  { key: 'try', title: 'Try next', accent: 'border-t-gold', text: 'text-gold' },
];

export const PHASE_TITLES: Record<RetroPhase, string> = {
  lobby: 'Last retro’s actions',
  boss: 'Boss result',
  hindsight: 'Hindsight vote',
  oracle: 'Oracle leaderboard',
  shoutouts: 'Shout-outs',
  columns: 'Three columns',
  dotVote: 'Vote on cards',
  actions: 'Action items',
  ended: 'Retro complete',
};

/** Label for the facilitator's next button, by current phase. */
export const NEXT_LABEL: Partial<Record<RetroPhase, string>> = {
  lobby: 'Next: boss result',
  boss: 'Next: hindsight vote',
  hindsight: 'Reveal the leaderboard',
  oracle: 'Next: shout-outs',
  shoutouts: 'Next: three columns',
  columns: 'Next: vote on cards',
  dotVote: 'Next: action items',
  actions: 'End retro',
};

export function nameOf(retro: PublicRetroView, memberId: string | null): string {
  if (!memberId) return 'Someone';
  return retro.players.find((p) => p.memberId === memberId)?.name ?? retro.leaderboard?.find((r) => r.memberId === memberId)?.name ?? 'Someone';
}
