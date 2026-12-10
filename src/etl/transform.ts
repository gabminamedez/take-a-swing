import { createHash } from "node:crypto";
import {
  SEASON,
  type PlayerRow,
  type RawPerson,
  type RawTeam,
  type TeamRow,
} from "./types";

const DIVISION_WORD: Record<string, "East" | "Central" | "West"> = {
  East: "East",
  Central: "Central",
  West: "West",
};

export function normalizeTeam(t: RawTeam): TeamRow {
  const league = t.league?.name === "American League" ? "AL" : t.league?.name === "National League" ? "NL" : null;
  const word = DIVISION_WORD[t.division?.name?.split(" ").pop() ?? ""];
  if (!league || !word) throw new Error(`Cannot normalize league/division for team ${t.id}`);
  return { id: t.id, name: t.name, abbreviation: t.abbreviation, league, division: `${league} ${word}` };
}

const COUNTRY_CODES: Record<string, string> = {
  USA: "USA", "Dominican Republic": "DOM", Venezuela: "VEN", Cuba: "CUB", "Puerto Rico": "PRI",
  Canada: "CAN", Mexico: "MEX", Japan: "JPN", Colombia: "COL", Panama: "PAN",
  "Republic of Korea": "KOR", Curacao: "CUW", Australia: "AUS", Italy: "ITA", Aruba: "ABW",
  Taiwan: "TWN", Bahamas: "BHS", Germany: "DEU", Nicaragua: "NIC", Honduras: "HND",
  Peru: "PER", Slovakia: "SVK", "United Kingdom": "GBR", Netherlands: "NLD", Brazil: "BRA",
  "Virgin Islands": "VIR", "U.S. Virgin Islands": "VIR", Lithuania: "LTU", Czechia: "CZE",
  "Czech Republic": "CZE", France: "FRA", Spain: "ESP", Philippines: "PHL", China: "CHN",
  Ireland: "IRL", Jamaica: "JAM", Belgium: "BEL",
};

/** Feed is inconsistent (full names and some ISO codes); normalize to ISO alpha-3. */
export function countryCode(raw: string | undefined): string | null {
  const v = raw?.trim();
  if (!v) return null;
  if (/^[A-Z]{3}$/.test(v)) return v;
  return COUNTRY_CODES[v] ?? v;
}

/** Baseball age: age on June 30 of the season. */
export function ageInSeason(birthDate: string | undefined, season = SEASON): number | null {
  if (!birthDate) return null;
  const [y, m, d] = birthDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  let age = season - y;
  if (m > 6 || (m === 6 && d > 30)) age -= 1;
  return age;
}

export function handCode(code: string | undefined): string | null {
  return code === "L" || code === "R" || code === "S" ? code : null;
}

export function parseJersey(n: string | undefined): number | null {
  if (!n || !/^\d{1,2}$/.test(n)) return null;
  return Number(n);
}

export function headshotUrl(id: number) {
  return `https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/${id}/headshot/67/current.png`;
}

export function hashPlayer(p: Omit<PlayerRow, "sourceHash" | "age"> & Partial<Pick<PlayerRow, "sourceHash" | "age">>): string {
  const { id, teamId, fullName, jerseyNumber, position, bats, throws, birthDate, birthCity, birthRegion, birthCountry, headshotUrl: h, active } = p;
  return createHash("sha256")
    .update(JSON.stringify([id, teamId, fullName, jerseyNumber, position, bats, throws, birthDate, birthCity, birthRegion, birthCountry, h, active]))
    .digest("hex");
}

/** Returns null for people without a current MLB team in the team table. */
export function normalizePlayer(p: RawPerson, teamIds: Set<number>): PlayerRow | null {
  const teamId = p.currentTeam?.id;
  if (!teamId || !teamIds.has(teamId)) return null;
  const base = {
    id: p.id,
    teamId,
    fullName: p.fullName?.trim(),
    jerseyNumber: parseJersey(p.primaryNumber),
    position: p.primaryPosition?.abbreviation ?? null,
    bats: handCode(p.batSide?.code),
    throws: handCode(p.pitchHand?.code),
    birthDate: p.birthDate ?? null,
    birthCity: p.birthCity?.trim() || null,
    birthRegion: p.birthStateProvince?.trim() || null,
    birthCountry: countryCode(p.birthCountry),
    headshotUrl: headshotUrl(p.id),
    active: p.active ?? true,
  };
  return { ...base, age: ageInSeason(p.birthDate), sourceHash: hashPlayer(base) };
}
