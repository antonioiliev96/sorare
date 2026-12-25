import { ScorePill } from "@/components/score-pill";
import { DecisiveChip } from "@/components/decisive-chip";
import { didPlay, formatScore, resultFor, teamCode } from "@/lib/sorare/stats";
import type { GameDetail, Team } from "@/lib/sorare/types";

const RESULT_STYLES = {
  W: "text-emerald-600 dark:text-emerald-400",
  D: "text-zinc-500",
  L: "text-red-600 dark:text-red-400",
} as const;

const RESULT_NAMES = { W: "Win", D: "Draw", L: "Loss" } as const;

function TeamCode({ team, own }: { team: Team; own: boolean }) {
  return (
    <abbr
      title={team.name}
      className={`no-underline ${own ? "font-semibold" : "text-zinc-600 dark:text-zinc-300"}`}
    >
      {teamCode(team)}
    </abbr>
  );
}

export function GameTable({ games }: { games: GameDetail[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <table className="w-full text-sm">
        <caption className="sr-only">Score in each game against the selected team</caption>
        <thead className="whitespace-nowrap border-b border-zinc-200 text-left text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Date</th>
            <th scope="col" className="px-3 py-2 font-medium">Match</th>
            <th scope="col" className="px-3 py-2 font-medium">
              <abbr title="Result" className="no-underline">Res.</abbr>
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Min</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Score</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Decisive</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">All-around</th>
            <th scope="col" className="min-w-48 px-3 py-2 font-medium">Decisive actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {games.map((game) => {
            const played = didPlay(game);
            const result = resultFor(game);
            const actions = [
              ...game.positiveDecisive.map((s) => ({ ...s, positive: true })),
              ...game.negativeDecisive.map((s) => ({ ...s, positive: false })),
            ].filter((s) => s.statValue > 0);

            return (
              <tr key={game.gameId} className={played ? "" : "text-zinc-500"}>
                <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                  <time dateTime={game.date}>
                    {new Date(game.date).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                </td>
                <th scope="row" className="px-3 py-2 text-left font-normal">
                  <span className="whitespace-nowrap">
                    <TeamCode team={game.homeTeam} own={game.homeTeam.slug === game.ownTeamSlug} />{" "}
                    <span className="font-mono tabular-nums">
                      {game.homeScore ?? "-"}:{game.awayScore ?? "-"}
                    </span>{" "}
                    <TeamCode team={game.awayTeam} own={game.awayTeam.slug === game.ownTeamSlug} />
                  </span>
                  {game.competition && (
                    <span className="block text-xs text-zinc-500">{game.competition}</span>
                  )}
                </th>
                <td className={`px-3 py-2 font-semibold ${result ? RESULT_STYLES[result] : ""}`}>
                  {result ? (
                    <abbr title={RESULT_NAMES[result]} className="no-underline">
                      {result}
                    </abbr>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">
                  {played ? game.minsPlayed : "DNP"}
                </td>
                <td className="px-3 py-2 text-right">
                  <ScorePill score={game.score} muted={!played} />
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">
                  {played ? formatScore(game.decisiveScore) : "-"}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">
                  {played ? `${game.allAroundScore > 0 ? "+" : ""}${formatScore(game.allAroundScore)}` : "-"}
                </td>
                <td className="px-3 py-2">
                  {actions.length === 0 ? (
                    <span className="text-zinc-400">-</span>
                  ) : (
                    <ul className="flex flex-wrap gap-1">
                      {actions.map((s) => (
                        <li key={s.stat}>
                          <DecisiveChip stat={s.stat} count={s.statValue} positive={s.positive} />
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="border-t border-zinc-200 px-3 py-2 text-xs text-zinc-500 dark:border-zinc-800">
        Bold = the player&apos;s team. DNP = did not play. Switch to Cards to see the all-around
        breakdown of each game.
      </p>
    </div>
  );
}
