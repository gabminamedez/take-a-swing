import type { RawCapture } from "./extract";
import type { PlayerRow, PoolEntry } from "./types";
import { SEASON } from "./types";
import { hashPlayer } from "./transform";

/**
 * Jersey fallback: the bulk players feed omits numbers for some players. For the
 * teams of pool players missing one, read that team's season roster (one call per
 * affected team, still no per-player calls).
 */
export async function fillMissingJerseys(players: PlayerRow[], pool: PoolEntry[]): Promise<RawCapture[]> {
  const byId = new Map(players.map((p) => [p.id, p]));
  const unresolved = () => pool.map((e) => byId.get(e.playerId)!).filter((p) => p && p.jerseyNumber === null);
  const captures: RawCapture[] = [];
  const fetched = new Set<number>();

  async function readRoster(teamId: number) {
    fetched.add(teamId);
    const params = { rosterType: "fullSeason", season: String(SEASON) };
    const res = await fetch(`https://statsapi.mlb.com/api/v1/teams/${teamId}/roster?${new URLSearchParams(params)}`);
    if (!res.ok) return; // the check reports anything still unresolved
    const payload = (await res.json()) as { roster?: { person: { id: number }; jerseyNumber?: string }[] };
    captures.push({ endpoint: `/teams/${teamId}/roster`, params, payload, fetchedAt: new Date() });
    for (const r of payload.roster ?? []) {
      const p = byId.get(r.person.id);
      const n = Number(r.jerseyNumber);
      if (p && p.jerseyNumber === null && r.jerseyNumber && Number.isInteger(n)) {
        p.jerseyNumber = n;
        p.sourceHash = hashPlayer({ ...p });
      }
    }
  }

  // 1) the player's current team; 2) traded players may only be listed on another club's roster.
  for (const teamId of new Set(unresolved().map((p) => p.teamId))) await readRoster(teamId);
  const allTeams = new Set(players.map((p) => p.teamId));
  for (const teamId of allTeams) {
    if (!unresolved().length) break;
    if (!fetched.has(teamId)) await readRoster(teamId);
  }
  return captures;
}
