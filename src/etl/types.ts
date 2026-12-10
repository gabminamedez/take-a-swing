export const SEASON = 2026;
export const POOL_PER_TEAM = 10;
export const TEAM_COUNT = 30;
export const RANKING_METHOD =
  "top10_per_team:hitters=plate_appearances,pitchers=batters_faced,two_way=max";

export type RawTeam = {
  id: number;
  name: string;
  abbreviation: string;
  league?: { name?: string };
  division?: { name?: string };
};

export type RawPerson = {
  id: number;
  fullName: string;
  primaryNumber?: string;
  birthDate?: string;
  birthCity?: string;
  birthStateProvince?: string;
  birthCountry?: string;
  active?: boolean;
  currentTeam?: { id: number };
  primaryPosition?: { abbreviation?: string };
  batSide?: { code?: string };
  pitchHand?: { code?: string };
};

export type RawSplit = {
  player: { id: number };
  stat: { plateAppearances?: number; battersFaced?: number };
};

export type TeamRow = {
  id: number;
  name: string;
  abbreviation: string;
  league: "AL" | "NL";
  division: string; // "AL East" | "AL Central" | "AL West" | "NL ..."
};

export type PlayerRow = {
  id: number;
  teamId: number;
  fullName: string;
  jerseyNumber: number | null;
  position: string | null;
  bats: string | null;
  throws: string | null;
  birthDate: string | null;
  birthCity: string | null;
  birthRegion: string | null;
  birthCountry: string | null;
  headshotUrl: string;
  active: boolean;
  age: number | null; // as of the 2026 season; derived, not stored
  sourceHash: string;
};

export type PoolEntry = {
  playerId: number;
  teamId: number;
  rankInTeam: number;
  rankScore: number;
};

export type Counts = { inserted: number; updated: number; unchanged: number };
export type CheckResult = { name: string; passed: boolean; detail?: string };
