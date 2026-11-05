import { Avatar } from '@/components/ui/Avatar';
import { Panel } from '@/components/ui/Panel';
import { cx } from '@/lib/cx';
import { nameOf } from '../../shared/retro-meta';
import type { RetroHostProps } from './types';

export function OracleLeaderboard({ retro }: RetroHostProps) {
  const rows = retro.leaderboard ?? [];
  return (
    <main className="grid flex-1 items-start gap-6 px-6 py-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] 2xl:px-10">
      <Panel title="Oracle leaderboard" aside={<span className="text-base text-gray-400">A fun team stat, not a performance metric.</span>}>
        {rows.length === 0 ? (
          <p className="text-lg text-gray-400">No points this sprint: nothing groomed in Sprint Raid was finished, or no hindsight values were confirmed.</p>
        ) : (
          <table className="w-full text-left text-lg">
            <thead className="font-display text-base uppercase tracking-widest text-gray-400">
              <tr>
                <th className="py-2 pr-2">#</th>
                <th className="py-2">Fighter</th>
                <th className="py-2 text-right">Oracle</th>
                <th className="py-2 text-right">Hunter</th>
                <th className="py-2 text-right">Streak</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.memberId} className={cx('border-t border-white/10', i === 0 && 'text-gold')}>
                  <td className="py-3 pr-2 font-display text-2xl font-bold">{i + 1}</td>
                  <td className="py-3">
                    <span className="flex items-center gap-3 font-display uppercase tracking-wide">
                      <Avatar name={r.name} size="sm" tone={i === 0 ? 'gold' : 'default'} />
                      {r.name}
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono">{r.oracle}</td>
                  <td className="py-3 text-right font-mono">{r.hunter}</td>
                  <td className="py-3 text-right font-mono">{r.streak > 0 ? `${r.streak}🔥` : '–'}</td>
                  <td className="py-3 text-right font-display text-2xl font-bold">{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-4 text-base text-gray-400">Oracle: 3 points when your first grooming vote matched hindsight, 1 when one card off.</p>
      </Panel>
      <Panel title="Told you so">
        {retro.toldYouSo.length === 0 ? (
          <p className="text-base text-gray-400">No outlier was proven right this sprint.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {retro.toldYouSo.map((t) => (
              <li key={`${t.storyKey}-${t.memberId}`} className="rounded border border-gold/40 bg-gold/5 p-4 text-base">
                <p className="font-display text-lg uppercase tracking-wide text-gold">{nameOf(retro, t.memberId)}</p>
                <p className="text-gray-200">
                  Voted <strong className="text-white">{t.firstVote}</strong> on {t.storyKey ?? t.storyTitle}. Hindsight says {t.hindsight}.
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </main>
  );
}
