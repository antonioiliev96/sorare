import { DecisiveChip } from "@/components/decisive-chip";
import { ScorePill } from "@/components/score-pill";
import { TeamBadge } from "@/components/team-badge";
import {
  categoryLabel,
  didPlay,
  formatScore,
  groupAllAround,
  resultFor,
  statLabel,
} from "@/lib/sorare/stats";
import type { GameDetail } from "@/lib/sorare/types";

const RESULT_STYLES = {
  W: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  D: "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  L: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
} as const;

const RESULT_NAMES = { W: "Win", D: "Draw", L: "Loss" } as const;

export function GameCard({ game }: { game: GameDetail }) {
  const played = didPlay(game);
  const result = resultFor(game);
  const decisive = [
    ...game.positiveDecisive.map((s) => ({ ...s, positive: true })),
    ...game.negativeDecisive.map((s) => ({ ...s, positive: false })),
  ].filter((s) => s.statValue > 0);
  const groups = groupAllAround(game.allAround);

  return (
    <article className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
        <ScorePill score={game.score} muted={!played} />

        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-medium">
            <TeamBadge name={game.homeTeam.name} pictureUrl={game.homeTeam.pictureUrl} size={20} />
            <span>{game.homeTeam.name}</span>
            <span className="font-mono tabular-nums">
              {game.homeScore ?? "-"} : {game.awayScore ?? "-"}
            </span>
            <span>{game.awayTeam.name}</span>
            <TeamBadge name={game.awayTeam.name} pictureUrl={game.awayTeam.pictureUrl} size={20} />
          </p>
          <p className="text-sm text-zinc-500">
            <time dateTime={game.date}>
              {new Date(game.date).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </time>
            {game.competition && <> · {game.competition}</>}
            {" · "}
            {played ? `${game.minsPlayed} min` : "Did not play"}
          </p>
        </div>

        {result && (
          <span className={`rounded-md px-2 py-1 text-xs font-semibold ${RESULT_STYLES[result]}`}>
            <span aria-hidden>{result}</span>
            <span className="sr-only">{RESULT_NAMES[result]}</span>
          </span>
        )}
      </div>

      {played && (
        <div className="space-y-3 border-t border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <div className="flex gap-2">
              <dt className="text-zinc-500">Decisive</dt>
              <dd className="font-mono font-semibold tabular-nums">{formatScore(game.decisiveScore)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-zinc-500">All-around</dt>
              <dd className="font-mono font-semibold tabular-nums">
                {game.allAroundScore > 0 ? "+" : ""}
                {formatScore(game.allAroundScore)}
              </dd>
            </div>
          </dl>

          {decisive.length > 0 && (
            <ul aria-label="Decisive actions" className="flex flex-wrap gap-2">
              {decisive.map((s) => (
                <li key={s.stat}>
                  <DecisiveChip stat={s.stat} count={s.statValue} positive={s.positive} />
                </li>
              ))}
            </ul>
          )}

          {groups.length > 0 && (
            <details className="group">
              <summary className="cursor-pointer text-sm font-medium text-cyan-700 hover:underline dark:text-cyan-400">
                All-around breakdown
              </summary>
              <div className="mt-3 grid items-start gap-4 sm:grid-cols-2">
                {groups.map((group) => (
                  <table key={group.category} className="w-full text-sm">
                    <caption className="pb-1 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      {categoryLabel(group.category)}
                    </caption>
                    <thead className="sr-only">
                      <tr>
                        <th scope="col">Stat</th>
                        <th scope="col">Count</th>
                        <th scope="col">Points</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.stats.map((s) => (
                        <tr key={s.stat} className="border-t border-zinc-100 dark:border-zinc-800">
                          <th scope="row" className="py-1 text-left font-normal">
                            {statLabel(s.stat)}
                          </th>
                          <td className="py-1 text-right font-mono tabular-nums text-zinc-500">
                            {s.statValue}
                          </td>
                          <td
                            className={`w-16 py-1 text-right font-mono tabular-nums ${
                              s.totalScore < 0
                                ? "text-red-600 dark:text-red-400"
                                : s.totalScore > 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-zinc-400"
                            }`}
                          >
                            {s.totalScore > 0 ? "+" : ""}
                            {s.totalScore.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </article>
  );
}
