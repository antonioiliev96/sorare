import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OpponentPicker } from "@/components/opponent-picker";
import { DecisiveChip } from "@/components/decisive-chip";
import { GameCard } from "@/components/game-card";
import { GameTable } from "@/components/game-table";
import { ViewSwitcher, parseView, type View } from "@/components/view-switcher";
import { getGameDetails, getGameIndex, getPlayer } from "@/lib/sorare/api";
import { SorareError } from "@/lib/sorare/client";
import type { GameDetail } from "@/lib/sorare/types";
import { formatScore, listOpponents, summarize } from "@/lib/sorare/stats";
import type { GameIndexEntry } from "@/lib/sorare/types";

type Props = PageProps<"/players/[slug]">;

export default function PlayerPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PlayerView {...props} />
    </Suspense>
  );
}

async function PlayerView({ params, searchParams }: Props) {
  const { slug } = await params;
  const { team, view: rawView } = await searchParams;
  const selected = typeof team === "string" && team ? team : null;
  const view = parseView(rawView);

  // Load the player first: for an unknown slug the history call fails with an error.
  const player = await getPlayer(slug);
  if (!player) notFound();
  const { entries: index, truncated } = await getGameIndex(slug);

  const opponents = listOpponents(index);
  const opponent = opponents.find((o) => o.slug === selected) ?? null;

  return (
    <div className="space-y-8">
      <Link href="/" className="text-sm text-cyan-700 hover:underline dark:text-cyan-400">
        &larr; New search
      </Link>

      <section className="flex items-center gap-4">
        {player.pictureUrl && (
          <Image
            src={player.pictureUrl}
            alt=""
            width={72}
            height={72}
            className="h-18 w-18 rounded-full bg-zinc-100 object-cover object-top dark:bg-zinc-800"
          />
        )}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{player.displayName}</h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            {[player.position, player.clubName ?? "No club"].filter(Boolean).join(" · ")}
          </p>
          <p className="text-sm text-zinc-500">
            {index.length} games in the history
            {index.length > 0 && <> since {formatDate(index[index.length - 1].date)}</>}
            {" · "}average in all games {formatScore(overallAverage(index))}
          </p>
          {truncated && (
            <p className="text-sm text-amber-700 dark:text-amber-400">
              Only the newest {index.length} games are loaded. Older games are not included.
            </p>
          )}
        </div>
      </section>

      {opponents.length === 0 ? (
        <p className="text-zinc-600 dark:text-zinc-400">Sorare has no game history for this player.</p>
      ) : (
        <OpponentPicker
          // Remount on a team change, so browser Back also resets the input text.
          key={opponent?.slug ?? "none"}
          playerSlug={slug}
          opponents={opponents}
          selected={opponent?.slug ?? null}
          view={view}
        />
      )}

      {selected && !opponent && (
        <p role="alert" className="text-zinc-600 dark:text-zinc-400">
          {player.displayName} did not play against this team in the Sorare history.
        </p>
      )}

      {opponent && (
        <Suspense key={opponent.slug} fallback={<StatsSkeleton />}>
          <TeamStats
            playerSlug={slug}
            playerName={player.displayName}
            opponentName={opponent.name}
            opponentSlug={opponent.slug}
            games={index.filter((g) => g.opponent.slug === opponent.slug)}
            overall={overallAverage(index)}
            view={view}
          />
        </Suspense>
      )}
    </div>
  );
}

async function TeamStats({
  playerSlug,
  playerName,
  opponentName,
  opponentSlug,
  games,
  overall,
  view,
}: {
  playerSlug: string;
  playerName: string;
  opponentName: string;
  opponentSlug: string;
  games: GameIndexEntry[];
  overall: number | null;
  view: View;
}) {
  let details: GameDetail[];
  try {
    details = await getGameDetails(
      playerSlug,
      games.map((g) => ({ gameId: g.gameId, ownTeamSlug: g.ownTeamSlug })),
    );
  } catch (error) {
    // Keep the player header and the team picker; fail only this section.
    console.error(error);
    const retryParams = new URLSearchParams({ team: opponentSlug });
    if (view !== "cards") retryParams.set("view", view);
    return (
      <section role="alert" className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">
          The games against {opponentName} did not load
        </h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          {error instanceof SorareError && error.isRateLimit
            ? "The Sorare API limits the number of requests. Wait one minute and try again."
            : "The Sorare API did not answer. Try again."}
        </p>
        <a
          href={`/players/${playerSlug}?${retryParams}`}
          className="inline-block rounded-lg bg-cyan-600 px-5 py-3 font-medium text-white hover:bg-cyan-700"
        >
          Try again
        </a>
      </section>
    );
  }
  details.sort((a, b) => b.date.localeCompare(a.date));
  const summary = summarize(details);
  const diff =
    summary.averageScore != null && overall != null ? summary.averageScore - overall : null;

  return (
    <section aria-labelledby="vs-heading" className="space-y-6">
      <h2 id="vs-heading" className="text-xl font-semibold tracking-tight">
        {playerName} against {opponentName}
      </h2>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Average score" value={formatScore(summary.averageScore)}>
          {diff != null && (
            <span className={diff >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>
              {diff >= 0 ? "+" : ""}
              {diff.toFixed(1)} vs. all games
            </span>
          )}
        </Tile>
        <Tile label="Best / worst" value={`${formatScore(summary.bestScore)} / ${formatScore(summary.worstScore)}`} />
        <Tile
          label="Decisive / all-around"
          value={`${formatScore(summary.averageDecisive)} / ${formatScore(summary.averageAllAround)}`}
        >
          Average per game
        </Tile>
        <Tile label="Games played" value={`${summary.gamesPlayed} of ${summary.gamesFound}`}>
          {summary.wins}W {summary.draws}D {summary.losses}L
          {summary.averageMinutes != null && <> · {Math.round(summary.averageMinutes)} min avg</>}
        </Tile>
      </dl>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
          Decisive actions in these games
        </h3>
        {summary.decisive.length === 0 ? (
          <p className="text-sm text-zinc-500">No decisive actions.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {summary.decisive.map((d) => (
              <li key={d.stat}>
                <DecisiveChip stat={d.stat} count={d.count} positive={d.positive} size="md" />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Games</h3>
          <ViewSwitcher playerSlug={playerSlug} teamSlug={opponentSlug} view={view} />
        </div>
        {view === "table" ? (
          <GameTable games={details} />
        ) : (
          <ol className="space-y-3">
            {details.map((game) => (
              <li key={game.gameId}>
                <GameCard game={game} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function Tile({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</dt>
      <dd className="mt-1 whitespace-nowrap font-mono text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
      {children && <dd className="mt-1 text-xs text-zinc-500">{children}</dd>}
    </div>
  );
}

function overallAverage(index: GameIndexEntry[]): number | null {
  // The index has no minutes. A score of 0 almost always means the player
  // did not play, so leave those games out.
  const scores = index.map((g) => g.score).filter((s) => s > 0);
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function PageSkeleton() {
  return (
    <div aria-busy className="space-y-6">
      <p className="sr-only">Loading the player history...</p>
      <div className="flex items-center gap-4">
        <div className="h-18 w-18 rounded-full bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800" />
        <div className="space-y-2">
          <div className="h-6 w-48 rounded bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800" />
          <div className="h-4 w-32 rounded bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800" />
        </div>
      </div>
      <div className="h-12 rounded-lg bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800" />
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div aria-busy className="space-y-4">
      <p className="text-sm text-zinc-500">Loading the games...</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-xl bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800" />
        ))}
      </div>
    </div>
  );
}
