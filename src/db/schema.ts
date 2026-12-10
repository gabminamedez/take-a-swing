import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";
import type { Feedback } from "./feedback";

// RLS is enabled on every table with no policies: the anon/authenticated roles
// get no access. All reads and writes go through the server (direct Postgres
// connection, which bypasses RLS).

export const teams = pgTable("teams", {
  id: integer("id").primaryKey(), // MLB team id
  name: text("name").notNull(),
  abbreviation: text("abbreviation").notNull(),
  league: text("league").notNull(), // AL | NL
  division: text("division").notNull(), // e.g. AL East
}, (t) => [
  check("teams_league_check", sql`${t.league} in ('AL', 'NL')`),
]).enableRLS();

export const players = pgTable("players", {
  id: integer("id").primaryKey(), // MLB person id
  teamId: integer("team_id").references(() => teams.id),
  fullName: text("full_name").notNull(),
  jerseyNumber: smallint("jersey_number"),
  position: text("position"),
  bats: text("bats"),
  throws: text("throws"),
  birthDate: date("birth_date"),
  birthCity: text("birth_city"),
  birthRegion: text("birth_region"),
  birthCountry: text("birth_country"),
  headshotUrl: text("headshot_url"),
  active: boolean("active").notNull().default(true),
  sourceHash: text("source_hash").notNull(), // change detection
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("players_team_id_idx").on(t.teamId),
  index("players_active_name_idx").on(t.active, t.fullName),
]).enableRLS();

export const ingestionRuns = pgTable("ingestion_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  trigger: text("trigger").notNull(), // local | schedule | manual
  status: text("status").notNull().default("running"), // running | ok | failed | dry_run
  counts: jsonb("counts").$type<{ inserted: number; updated: number; unchanged: number }>(),
  checks: jsonb("checks"),
  error: text("error"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (t) => [
  check("ingestion_runs_trigger_check", sql`${t.trigger} in ('local', 'schedule', 'manual')`),
  check("ingestion_runs_status_check", sql`${t.status} in ('running', 'ok', 'failed', 'dry_run')`),
]).enableRLS();

export const rawPayloads = pgTable("raw_payloads", {
  id: uuid("id").primaryKey().defaultRandom(),
  runId: uuid("run_id").notNull().references(() => ingestionRuns.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull(),
  params: jsonb("params"),
  payload: jsonb("payload").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("raw_payloads_run_id_idx").on(t.runId),
]).enableRLS();

export const poolVersions = pgTable("pool_versions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  season: integer("season").notNull(),
  ingestionRunId: uuid("ingestion_run_id").references(() => ingestionRuns.id),
  rankingMethod: text("ranking_method").notNull(),
  status: text("status").notNull().default("active"), // active | retired
}, (t) => [
  check("pool_versions_status_check", sql`${t.status} in ('active', 'retired')`),
  // at most one active pool at a time
  uniqueIndex("pool_versions_one_active_idx").on(t.status).where(sql`${t.status} = 'active'`),
]).enableRLS();

export const poolPlayers = pgTable("pool_players", {
  poolVersionId: integer("pool_version_id").notNull().references(() => poolVersions.id),
  playerId: integer("player_id").notNull().references(() => players.id),
  teamId: integer("team_id").notNull().references(() => teams.id),
  rankInTeam: smallint("rank_in_team").notNull(),
  rankScore: numeric("rank_score").notNull(),
}, (t) => [
  primaryKey({ columns: [t.poolVersionId, t.playerId] }),
  check("pool_players_rank_check", sql`${t.rankInTeam} between 1 and 10`),
]).enableRLS();

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey().references(() => authUsers.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull().unique(),
  avatarUrl: text("avatar_url"),
  poolVersionId: integer("pool_version_id").notNull().references(() => poolVersions.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const games = pgTable("games", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  gameNumber: smallint("game_number").notNull(),
  answerPlayerId: integer("answer_player_id").notNull().references(() => players.id),
  status: text("status").notNull().default("new"), // new | playing | won | lost
  attemptsUsed: smallint("attempts_used").notNull().default(0),
  points: smallint("points").notNull().default(0),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [
  unique("games_user_game_number_key").on(t.userId, t.gameNumber),
  unique("games_user_answer_key").on(t.userId, t.answerPlayerId),
  check("games_game_number_check", sql`${t.gameNumber} between 1 and 300`),
  check("games_status_check", sql`${t.status} in ('new', 'playing', 'won', 'lost')`),
  check("games_attempts_used_check", sql`${t.attemptsUsed} between 0 and 5`),
  check("games_points_check", sql`${t.points} between 0 and 100`),
  index("games_answer_player_idx").on(t.answerPlayerId),
]).enableRLS();

export const attempts = pgTable("attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  gameId: uuid("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
  attemptNumber: smallint("attempt_number").notNull(),
  kind: text("kind").notNull(), // guess | scout
  playerId: integer("player_id").references(() => players.id), // null for scout
  feedback: jsonb("feedback").$type<Feedback>(), // null for scout
  scoutText: text("scout_text"), // null for guess
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  unique("attempts_game_attempt_number_key").on(t.gameId, t.attemptNumber),
  check("attempts_attempt_number_check", sql`${t.attemptNumber} between 1 and 5`),
  check("attempts_kind_check", sql`${t.kind} in ('guess', 'scout')`),
  check(
    "attempts_kind_fields_check",
    sql`(${t.kind} = 'guess' and ${t.playerId} is not null and ${t.feedback} is not null and ${t.scoutText} is null)
     or (${t.kind} = 'scout' and ${t.scoutText} is not null and ${t.playerId} is null and ${t.feedback} is null)`,
  ),
]).enableRLS();
