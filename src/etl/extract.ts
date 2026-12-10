import { SEASON, type RawPerson, type RawSplit, type RawTeam } from "./types";

const BASE = "https://statsapi.mlb.com/api/v1";

export type RawCapture = {
  endpoint: string;
  params: Record<string, string | number>;
  payload: unknown;
  fetchedAt: Date;
};

async function fetchJson<T>(endpoint: string, params: Record<string, string | number>) {
  const url = `${BASE}${endpoint}?${new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  )}`;
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const payload = (await res.json()) as T;
      const capture: RawCapture = { endpoint, params, payload, fetchedAt: new Date() };
      return { payload, capture };
    } catch (err) {
      lastError = err;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  throw lastError;
}

/** Four bulk calls total; nothing is fetched per player. */
export async function extract() {
  const season = SEASON;
  const [teams, people, hitting, pitching] = await Promise.all([
    fetchJson<{ teams: RawTeam[] }>("/teams", { sportId: 1, season }),
    fetchJson<{ people: RawPerson[] }>("/sports/1/players", { season }),
    fetchJson<{ stats: { splits: RawSplit[] }[] }>("/stats", {
      stats: "season", group: "hitting", season, sportIds: 1, playerPool: "ALL", limit: 2000,
    }),
    fetchJson<{ stats: { splits: RawSplit[] }[] }>("/stats", {
      stats: "season", group: "pitching", season, sportIds: 1, playerPool: "ALL", limit: 2000,
    }),
  ]);
  return {
    teams: teams.payload.teams,
    people: people.payload.people,
    hittingSplits: hitting.payload.stats?.[0]?.splits ?? [],
    pitchingSplits: pitching.payload.stats?.[0]?.splits ?? [],
    captures: [teams.capture, people.capture, hitting.capture, pitching.capture],
  };
}
