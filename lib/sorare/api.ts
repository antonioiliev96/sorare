import "server-only";

import { cacheLife } from "next/cache";

import { PAGE_SIZE, SorareError, sorareQuery } from "./client";
import type {
  GameDetail,
  GameIndexEntry,
  PlayerSummary,
  Stat,
  Team,
  TeamKind,
} from "./types";

// Sorare turned off schema introspection. The field names below come from
// tests against the live API. Keep all queries in this file.

/** Upper limit for history pages, so one request cannot run forever. */
const MAX_INDEX_PAGES = 40;

type RawTeam = {
  __typename: string;
  slug: string;
  name: string;
  code?: string | null;
  pictureUrl?: string | null;
};

function toTeam(raw: RawTeam): Team {
  return {
    slug: raw.slug,
    name: raw.name,
    code: raw.code ?? null,
    pictureUrl: raw.pictureUrl ?? null,
    kind: (raw.__typename === "NationalTeam" ? "NationalTeam" : "Club") as TeamKind,
  };
}

const PLAYER_FIELDS = `
  slug
  displayName
  position
  pictureUrl
  activeClub { name }
`;

type RawPlayer = {
  slug: string;
  displayName: string;
  position: string | null;
  pictureUrl: string | null;
  sport?: string;
  activeClub: { name: string } | null;
};

function toPlayerSummary(raw: RawPlayer): PlayerSummary {
  return {
    slug: raw.slug,
    displayName: raw.displayName,
    position: raw.position,
    pictureUrl: raw.pictureUrl,
    clubName: raw.activeClub?.name ?? null,
  };
}

export async function searchPlayers(query: string): Promise<PlayerSummary[]> {
  "use cache";
  // Search text comes from any visitor, so keep these entries short-lived.
  cacheLife("hours");

  const data = await sorareQuery<{
    searchPlayers: { hits: { player: RawPlayer | null }[] } | null;
  }>(
    `query SearchPlayers($q: String!) {
      searchPlayers(query: $q) {
        hits {
          ... on ComposeTeamBenchCommonPlayer {
            player { ... on Player { sport ${PLAYER_FIELDS} } }
          }
        }
      }
    }`,
    { q: query },
  );

  return (data.searchPlayers?.hits ?? [])
    .map((hit) => hit.player)
    .filter((p): p is RawPlayer => p != null && p.sport === "FOOTBALL")
    .map(toPlayerSummary);
}

export async function getPlayer(slug: string): Promise<PlayerSummary | null> {
  "use cache";
  cacheLife("days");

  let data: { anyPlayer: RawPlayer | null };
  try {
    data = await sorareQuery(
      `query Player($slug: String!) {
        anyPlayer(slug: $slug) { ... on Player { sport ${PLAYER_FIELDS} } }
      }`,
      { slug },
    );
  } catch (error) {
    if (error instanceof SorareError && error.code === "NOT_FOUND") return null;
    throw error;
  }
  const player = data.anyPlayer;
  // Other sports, or types without the Player fragment, return no football slug.
  if (!player?.slug || player.sport !== "FOOTBALL") return null;
  return toPlayerSummary(player);
}

type RawIndexNode = {
  score: number | null;
  anyGame: {
    id: string;
    date: string;
    statusTyped: string;
    homeTeam: RawTeam | null;
    awayTeam: RawTeam | null;
  } | null;
  anyPlayerGameStats: { anyTeam: { slug: string } | null } | null;
};

const GAME_INDEX_QUERY = `query GameIndex($slug: String!, $after: String) {
  anyPlayer(slug: $slug) {
    ... on Player {
      allPlayerGameScores(first: ${PAGE_SIZE.gameIndex}, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes {
          score
          anyGame {
            id
            date
            statusTyped
            homeTeam { __typename slug name }
            awayTeam { __typename slug name }
          }
          anyPlayerGameStats { ... on PlayerGameStats { anyTeam { slug } } }
        }
      }
    }
  }
}`;

type GameIndexPage = {
  entries: GameIndexEntry[];
  nextCursor: string | null;
};

/**
 * Each page has its own cache entry. When a later page fails (for example on
 * the rate limit), a retry reuses the pages that already loaded.
 */
async function getGameIndexPage(slug: string, after: string | null): Promise<GameIndexPage> {
  "use cache";
  cacheLife("hours");

  const data: {
    anyPlayer: {
      allPlayerGameScores: {
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        nodes: RawIndexNode[];
      };
    } | null;
  } = await sorareQuery(GAME_INDEX_QUERY, { slug, after });

  const connection = data.anyPlayer?.allPlayerGameScores;
  if (!connection) return { entries: [], nextCursor: null };

  const entries: GameIndexEntry[] = [];
  for (const node of connection.nodes) {
    const game = node.anyGame;
    const ownTeamSlug = node.anyPlayerGameStats?.anyTeam?.slug;
    if (!game || game.statusTyped !== "played" || !game.homeTeam || !game.awayTeam) continue;

    // Skip the game when we cannot tell which side is the opponent: no team in
    // the stats, or a team that is neither side (for example after a slug change).
    const isHome = game.homeTeam.slug === ownTeamSlug;
    const isAway = game.awayTeam.slug === ownTeamSlug;
    if (!ownTeamSlug || isHome === isAway) continue;

    entries.push({
      gameId: game.id,
      date: game.date,
      score: node.score ?? 0,
      ownTeamSlug,
      opponent: toTeam(isHome ? game.awayTeam : game.homeTeam),
    });
  }

  const { hasNextPage, endCursor } = connection.pageInfo;
  return { entries, nextCursor: hasNextPage ? endCursor : null };
}

export type GameIndex = {
  entries: GameIndexEntry[];
  /** True when older games exist past the page limit and are not loaded. */
  truncated: boolean;
};

/**
 * Load the cheap list of all played games of a player, newest first. It has
 * only the fields needed to find the opponent, so it fits in large pages.
 */
export async function getGameIndex(slug: string): Promise<GameIndex> {
  const entries: GameIndexEntry[] = [];
  let after: string | null = null;

  for (let page = 0; page < MAX_INDEX_PAGES; page++) {
    const result = await getGameIndexPage(slug, after);
    entries.push(...result.entries);
    if (!result.nextCursor) return { entries, truncated: false };
    after = result.nextCursor;
  }
  return { entries, truncated: true };
}

const DETAIL_FIELDS = `
  score
  ... on PlayerGameScore {
    allAroundScore
    decisiveScore { totalScore }
    positiveDecisiveStats { category stat statValue totalScore }
    negativeDecisiveStats { category stat statValue totalScore }
    detailedScore { category stat statValue totalScore }
  }
  anyPlayerGameStats { ... on PlayerGameStats { minsPlayed } }
  anyGame {
    id
    date
    ... on Game { homeScore awayScore }
    competition { name }
    homeTeam { __typename slug name code pictureUrl }
    awayTeam { __typename slug name code pictureUrl }
  }
`;

type RawDetail = {
  score: number | null;
  allAroundScore: number | null;
  decisiveScore: { totalScore: number } | null;
  positiveDecisiveStats: Stat[] | null;
  negativeDecisiveStats: Stat[] | null;
  detailedScore: Stat[] | null;
  anyPlayerGameStats: { minsPlayed: number | null } | null;
  anyGame: {
    id: string;
    date: string;
    homeScore?: number | null;
    awayScore?: number | null;
    competition: { name: string } | null;
    homeTeam: RawTeam;
    awayTeam: RawTeam;
  };
};

// The decisive level and the decisive actions also appear in detailedScore.
// They are shown in their own section, so leave them out of the breakdown.
const NON_ALL_AROUND_CATEGORIES = new Set([
  "UNKNOWN",
  "POSITIVE_DECISIVE_STAT",
  "NEGATIVE_DECISIVE_STAT",
]);

function toGameDetail(raw: RawDetail, ownTeamSlug: string): GameDetail {
  const game = raw.anyGame;
  return {
    gameId: game.id,
    date: game.date,
    competition: game.competition?.name ?? null,
    homeTeam: toTeam(game.homeTeam),
    awayTeam: toTeam(game.awayTeam),
    homeScore: game.homeScore ?? null,
    awayScore: game.awayScore ?? null,
    ownTeamSlug,
    minsPlayed: raw.anyPlayerGameStats?.minsPlayed ?? null,
    score: raw.score ?? 0,
    decisiveScore: raw.decisiveScore?.totalScore ?? 0,
    allAroundScore: raw.allAroundScore ?? 0,
    positiveDecisive: raw.positiveDecisiveStats ?? [],
    negativeDecisive: raw.negativeDecisiveStats ?? [],
    allAround: (raw.detailedScore ?? []).filter(
      (s) => !NON_ALL_AROUND_CATEGORIES.has(s.category),
    ),
  };
}

type GameRef = { gameId: string; ownTeamSlug: string };

async function getGameDetailsChunk(slug: string, chunk: GameRef[]): Promise<GameDetail[]> {
  "use cache";
  cacheLife("hours");

  const aliases = chunk
    .map((g, i) => {
      // playerGameScore wants the bare UUID, without the "Game:" prefix.
      const id = g.gameId.replace(/^Game:/, "");
      return `g${i}: playerGameScore(gameId: ${JSON.stringify(id)}) { ${DETAIL_FIELDS} }`;
    })
    .join("\n");

  const data = await sorareQuery<{
    anyPlayer: Record<string, RawDetail | null> | null;
  }>(
    `query GameDetails($slug: String!) {
      anyPlayer(slug: $slug) { ... on Player { ${aliases} } }
    }`,
    { slug },
  );

  return chunk.flatMap((g, i) => {
    const raw = data.anyPlayer?.[`g${i}`];
    return raw ? [toGameDetail(raw, g.ownTeamSlug)] : [];
  });
}

/**
 * Load full score details for some games of one player. Each chunk has its own
 * cache entry, so a retry after a failed chunk reuses the chunks that loaded.
 */
export async function getGameDetails(slug: string, games: GameRef[]): Promise<GameDetail[]> {
  const results: GameDetail[] = [];
  // Run the chunks one after another to stay polite to the rate limit.
  for (let i = 0; i < games.length; i += PAGE_SIZE.gameDetails) {
    results.push(...(await getGameDetailsChunk(slug, games.slice(i, i + PAGE_SIZE.gameDetails))));
  }
  return results;
}
