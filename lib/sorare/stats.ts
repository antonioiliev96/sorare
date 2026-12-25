import type { GameDetail, GameIndexEntry, Stat, Team } from "./types";

export type Opponent = Team & { games: number };

/** List each team the player played against, most games first. */
export function listOpponents(index: GameIndexEntry[]): Opponent[] {
  const bySlug = new Map<string, Opponent>();
  for (const entry of index) {
    const existing = bySlug.get(entry.opponent.slug);
    if (existing) existing.games += 1;
    else bySlug.set(entry.opponent.slug, { ...entry.opponent, games: 1 });
  }
  return [...bySlug.values()].sort(
    (a, b) => b.games - a.games || a.name.localeCompare(b.name),
  );
}

export function didPlay(game: GameDetail): boolean {
  return (game.minsPlayed ?? 0) > 0;
}

export type DecisiveTotal = { stat: string; count: number; positive: boolean };

export type Summary = {
  gamesFound: number;
  gamesPlayed: number;
  averageScore: number | null;
  bestScore: number | null;
  worstScore: number | null;
  averageDecisive: number | null;
  averageAllAround: number | null;
  averageMinutes: number | null;
  wins: number;
  draws: number;
  losses: number;
  decisive: DecisiveTotal[];
};

const average = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;

export type Result = "W" | "D" | "L";

export function resultFor(game: GameDetail): Result | null {
  if (game.homeScore == null || game.awayScore == null) return null;
  const isHome = game.homeTeam.slug === game.ownTeamSlug;
  const own = isHome ? game.homeScore : game.awayScore;
  const other = isHome ? game.awayScore : game.homeScore;
  if (own > other) return "W";
  if (own < other) return "L";
  return "D";
}

/**
 * Summarize the games against one opponent. Averages use only the games the
 * player played, because a game on the bench scores 0 and is not a real score.
 */
export function summarize(games: GameDetail[]): Summary {
  const played = games.filter(didPlay);
  const scores = played.map((g) => g.score);

  const decisive = new Map<string, DecisiveTotal>();
  for (const game of played) {
    for (const [list, positive] of [
      [game.positiveDecisive, true],
      [game.negativeDecisive, false],
    ] as const) {
      for (const s of list) {
        if (s.statValue <= 0) continue;
        const total = decisive.get(s.stat) ?? { stat: s.stat, count: 0, positive };
        total.count += s.statValue;
        decisive.set(s.stat, total);
      }
    }
  }

  let wins = 0;
  let draws = 0;
  let losses = 0;
  // Same base as the averages: only games the player played.
  for (const game of played) {
    const r = resultFor(game);
    if (r === "W") wins++;
    else if (r === "D") draws++;
    else if (r === "L") losses++;
  }

  return {
    gamesFound: games.length,
    gamesPlayed: played.length,
    averageScore: average(scores),
    bestScore: scores.length ? Math.max(...scores) : null,
    worstScore: scores.length ? Math.min(...scores) : null,
    averageDecisive: average(played.map((g) => g.decisiveScore)),
    averageAllAround: average(played.map((g) => g.allAroundScore)),
    averageMinutes: average(played.map((g) => g.minsPlayed ?? 0)),
    wins,
    draws,
    losses,
    decisive: [...decisive.values()].sort(
      (a, b) => Number(b.positive) - Number(a.positive) || b.count - a.count,
    ),
  };
}

const STAT_LABELS: Record<string, string> = {
  goals: "Goal",
  goal_assist: "Assist",
  assist_penalty_won: "Penalty won (assist)",
  clearance_off_line: "Clearance off the line",
  last_man_tackle: "Last man tackle",
  penalty_save: "Penalty save",
  red_card: "Red card",
  own_goals: "Own goal",
  penalty_conceded: "Penalty conceded",
  error_lead_to_goal: "Error leading to goal",
  mins_played: "Minutes played",
  yellow_card: "Yellow card",
  fouls: "Fouls",
  was_fouled: "Was fouled",
  error_lead_to_shot: "Error leading to shot",
  double_double: "Double double",
  triple_double: "Triple double",
  triple_triple: "Triple triple",
  poss_lost_ctrl: "Possession lost",
  duel_lost: "Duels lost",
  duel_won: "Duels won",
  interception_won: "Interceptions",
  big_chance_created: "Big chances created",
  adjusted_total_att_assist: "Key passes",
  accurate_pass: "Accurate passes",
  successful_final_third_passes: "Final third passes",
  ontarget_scoring_att: "Shots on target",
  won_contest: "Dribbles won",
  pen_area_entries: "Penalty area entries",
  penalty_kick_missed: "Penalty missed",
  big_chance_missed: "Big chances missed",
  saves: "Saves",
  saved_ibox: "Saves inside the box",
  good_high_claim: "High claims",
  punches: "Punches",
  dive_save: "Diving saves",
  dive_catch: "Diving catches",
  cross_not_claimed: "Crosses not claimed",
  six_second_violation: "Six second violation",
  gk_smother: "Smothers",
  accurate_keeper_sweeper: "Keeper sweeper actions",
  penalty_won: "Penalties won",
  won_tackle: "Tackles won",
  effective_clearance: "Clearances",
  blocked_scoring_att: "Blocked shots",
  clean_sheet_60: "Clean sheet",
  goals_conceded: "Goals conceded",
  long_pass_own_to_opp_success: "Long passes",
};

/** Team code such as "RMA". Fall back to the first letters of the name. */
export function teamCode(team: { code: string | null; name: string }): string {
  return team.code ?? team.name.replace(/[^\p{L}]/gu, "").slice(0, 3).toUpperCase();
}

export function statLabel(stat: string): string {
  if (STAT_LABELS[stat]) return STAT_LABELS[stat];
  const words = stat.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const CATEGORY_LABELS: Record<string, string> = {
  GENERAL: "General",
  DEFENDING: "Defending",
  POSSESSION: "Possession",
  PASSING: "Passing",
  ATTACKING: "Attacking",
  GOALKEEPING: "Goalkeeping",
};

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? statLabel(category.toLowerCase());
}

/** Keep only the stats that happened or gave points, grouped by category. */
export function groupAllAround(stats: Stat[]): { category: string; stats: Stat[] }[] {
  const groups = new Map<string, Stat[]>();
  for (const s of stats) {
    if (s.statValue === 0 && s.totalScore === 0) continue;
    if (s.stat === "mins_played") continue;
    const list = groups.get(s.category) ?? [];
    list.push(s);
    groups.set(s.category, list);
  }
  return [...groups.entries()].map(([category, list]) => ({ category, stats: list }));
}

/** Score bands, close to the colors in the Sorare app. */
export function scoreTone(score: number): string {
  if (score >= 75) return "bg-cyan-500 text-cyan-950";
  if (score >= 60) return "bg-emerald-500 text-emerald-950";
  if (score >= 45) return "bg-lime-400 text-lime-950";
  if (score >= 30) return "bg-amber-400 text-amber-950";
  if (score >= 15) return "bg-orange-500 text-orange-950";
  return "bg-red-500 text-red-950";
}

export function formatScore(value: number | null): string {
  return value == null ? "-" : value.toFixed(1);
}
