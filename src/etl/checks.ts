import {
  POOL_PER_TEAM,
  TEAM_COUNT,
  type CheckResult,
  type PlayerRow,
  type PoolEntry,
  type TeamRow,
} from "./types";

const REQUIRED_PLAYER_FIELDS = [
  "fullName", "teamId", "jerseyNumber", "position", "bats", "throws", "birthDate", "birthCountry",
] as const;

function result(name: string, problems: string[]): CheckResult {
  return {
    name,
    passed: problems.length === 0,
    ...(problems.length ? { detail: problems.slice(0, 10).join("; ") } : {}),
  };
}

/** Pure; the loader aborts and rolls back if any check fails. */
export function runChecks(teams: TeamRow[], players: PlayerRow[], pool: PoolEntry[]): CheckResult[] {
  const byId = new Map(players.map((p) => [p.id, p]));
  const checks: CheckResult[] = [];

  checks.push(result("30_teams", teams.length === TEAM_COUNT ? [] : [`found ${teams.length} teams`]));
  checks.push(
    result("teams_required_fields", teams.filter((t) => !t.name || !t.abbreviation || !t.league || !t.division).map((t) => `team ${t.id}`)),
  );

  const perTeam = new Map<number, number>();
  for (const e of pool) perTeam.set(e.teamId, (perTeam.get(e.teamId) ?? 0) + 1);
  const shape = teams.filter((t) => perTeam.get(t.id) !== POOL_PER_TEAM).map((t) => `${t.abbreviation}=${perTeam.get(t.id) ?? 0}`);
  if (pool.length !== TEAM_COUNT * POOL_PER_TEAM) shape.unshift(`pool size ${pool.length}`);
  checks.push(result("30_teams_x_10_pool_players", shape));

  const dupIds = pool.filter((e, i) => pool.findIndex((o) => o.playerId === e.playerId) !== i).map((e) => `id ${e.playerId}`);
  const seen = new Set<string>();
  const dupPeople: string[] = [];
  for (const e of pool) {
    const p = byId.get(e.playerId);
    if (!p) continue;
    const key = `${p.fullName}|${p.birthDate}`;
    if (seen.has(key)) dupPeople.push(p.fullName);
    seen.add(key);
  }
  checks.push(result("no_duplicate_players", [...dupIds, ...dupPeople]));

  const nulls: string[] = [];
  for (const e of pool) {
    const p = byId.get(e.playerId);
    if (!p) { nulls.push(`pool player ${e.playerId} missing`); continue; }
    for (const f of REQUIRED_PLAYER_FIELDS) {
      if (p[f] === null || p[f] === undefined || p[f] === "") nulls.push(`${p.fullName}.${f}`);
    }
  }
  checks.push(result("no_nulls_in_required_fields", nulls));

  // Jersey numbers come from the bulk feed, falling back to team rosters (see jersey.ts).
  const noJersey = pool.map((e) => byId.get(e.playerId)).filter((p) => p && p.jerseyNumber === null).map((p) => p!.fullName);
  checks.push(result("jersey_number_resolved", noJersey));

  return checks;
}

export const failedChecks = (checks: CheckResult[]) => checks.filter((c) => !c.passed);
