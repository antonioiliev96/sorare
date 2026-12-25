export type TeamKind = "Club" | "NationalTeam";

export type Team = {
  slug: string;
  name: string;
  /** Three-letter code, for example "RMA". Only in game details. */
  code: string | null;
  pictureUrl: string | null;
  kind: TeamKind;
};

export type PlayerSummary = {
  slug: string;
  displayName: string;
  position: string | null;
  pictureUrl: string | null;
  clubName: string | null;
};

export type Stat = {
  category: string;
  stat: string;
  statValue: number;
  totalScore: number;
};

/** One entry in the cheap list of all games of a player. */
export type GameIndexEntry = {
  gameId: string;
  date: string;
  score: number;
  ownTeamSlug: string;
  opponent: Team;
};

export type GameDetail = {
  gameId: string;
  date: string;
  competition: string | null;
  homeTeam: Team;
  awayTeam: Team;
  homeScore: number | null;
  awayScore: number | null;
  ownTeamSlug: string;
  minsPlayed: number | null;
  score: number;
  decisiveScore: number;
  allAroundScore: number;
  positiveDecisive: Stat[];
  negativeDecisive: Stat[];
  allAround: Stat[];
};
