import { eq } from "drizzle-orm";
import { ingestionRuns, rawPayloads } from "../db/schema";
import { failedChecks, runChecks } from "./checks";
import { connect } from "./db";
import { extract, type RawCapture } from "./extract";
import { fillMissingJerseys } from "./jersey";
import { upsertEntities, syncPool } from "./load";
import { playerScores, selectPool } from "./rank";
import { normalizePlayer, normalizeTeam } from "./transform";
import type { CheckResult, Counts } from "./types";

class Rollback extends Error {}
class ChecksFailed extends Error {
  constructor(readonly checks: CheckResult[]) {
    super(`Quality checks failed: ${failedChecks(checks).map((c) => `${c.name} (${c.detail ?? ""})`).join("; ")}`);
  }
}

function parseArgs(argv: string[]) {
  const dryRun = argv.includes("--dry-run");
  const t = argv.find((a) => a.startsWith("--trigger="))?.split("=")[1] ?? process.env.ETL_TRIGGER ?? "local";
  if (!["local", "schedule", "manual"].includes(t)) throw new Error(`Invalid trigger: ${t}`);
  return { dryRun, trigger: t as "local" | "schedule" | "manual" };
}

async function main() {
  const { dryRun, trigger } = parseArgs(process.argv.slice(2));
  const { client, db } = connect();
  const started = Date.now();
  const [run] = await db.insert(ingestionRuns).values({ trigger, status: "running" }).returning({ id: ingestionRuns.id });
  console.log(`run ${run.id} (${trigger}${dryRun ? ", dry-run" : ""})`);

  let counts: Counts | null = null;
  let checks: CheckResult[] | null = null;
  let status: "ok" | "failed" | "dry_run" = "failed";
  let error: string | null = null;
  let poolInfo = "";

  try {
    // Extract
    const raw = await extract();
    console.log(`extract: ${raw.people.length} people, ${raw.hittingSplits.length} hitting / ${raw.pitchingSplits.length} pitching lines`);

    // Transform + rank
    const teams = raw.teams.map(normalizeTeam);
    const teamIds = new Set(teams.map((t) => t.id));
    const players = raw.people.flatMap((p) => normalizePlayer(p, teamIds) ?? []);
    const pool = selectPool(players, playerScores(raw.hittingSplits, raw.pitchingSplits));
    const captures: RawCapture[] = [...raw.captures, ...(await fillMissingJerseys(players, pool))];
    console.log(`transform: ${teams.length} teams, ${players.length} players, pool ${pool.length}`);

    // Raw payloads are kept even when checks fail, for debugging.
    await db.insert(rawPayloads).values(
      captures.map((c) => ({ runId: run.id, endpoint: c.endpoint, params: c.params, payload: c.payload as object, fetchedAt: c.fetchedAt })),
    );

    // Load: one transaction; failed checks (or --dry-run) roll everything back.
    try {
      await db.transaction(async (tx) => {
        counts = await upsertEntities(tx, teams, players);
        checks = runChecks(teams, players, pool);
        if (failedChecks(checks).length) throw new ChecksFailed(checks);
        const p = await syncPool(tx, pool, run.id);
        poolInfo = p.changed ? `new pool version ${p.poolVersionId} activated` : `pool unchanged (version ${p.poolVersionId})`;
        if (dryRun) throw new Rollback();
      });
      status = "ok";
    } catch (err) {
      if (err instanceof Rollback) status = "dry_run";
      else throw err;
    }
  } catch (err) {
    status = "failed";
    error = err instanceof Error ? err.message : String(err);
    if (err instanceof ChecksFailed) checks = err.checks;
    if (err instanceof ChecksFailed) counts = null; // rolled back: nothing was written
  }

  await db
    .update(ingestionRuns)
    .set({ status, counts, checks, error, finishedAt: new Date() })
    .where(eq(ingestionRuns.id, run.id));
  await client.end();

  console.log(`load: ${counts ? JSON.stringify(counts) : "n/a"}${status === "dry_run" ? " (rolled back)" : ""}`);
  for (const c of (checks ?? []) as CheckResult[]) console.log(`check ${c.passed ? "pass" : "FAIL"}: ${c.name}${c.detail ? ` – ${c.detail}` : ""}`);
  if (poolInfo) console.log(dryRun ? `(dry-run) ${poolInfo}` : poolInfo);
  console.log(`${status} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  if (error) {
    console.error(error);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
