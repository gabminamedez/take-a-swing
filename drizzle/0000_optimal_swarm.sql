CREATE TABLE "attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" uuid NOT NULL,
	"attempt_number" smallint NOT NULL,
	"kind" text NOT NULL,
	"player_id" integer,
	"feedback" jsonb,
	"scout_text" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attempts_game_attempt_number_key" UNIQUE("game_id","attempt_number"),
	CONSTRAINT "attempts_attempt_number_check" CHECK ("attempts"."attempt_number" between 1 and 5),
	CONSTRAINT "attempts_kind_check" CHECK ("attempts"."kind" in ('guess', 'scout')),
	CONSTRAINT "attempts_kind_fields_check" CHECK (("attempts"."kind" = 'guess' and "attempts"."player_id" is not null and "attempts"."feedback" is not null and "attempts"."scout_text" is null)
     or ("attempts"."kind" = 'scout' and "attempts"."scout_text" is not null and "attempts"."player_id" is null and "attempts"."feedback" is null))
);
--> statement-breakpoint
ALTER TABLE "attempts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"game_number" smallint NOT NULL,
	"answer_player_id" integer NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"attempts_used" smallint DEFAULT 0 NOT NULL,
	"points" smallint DEFAULT 0 NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "games_user_game_number_key" UNIQUE("user_id","game_number"),
	CONSTRAINT "games_user_answer_key" UNIQUE("user_id","answer_player_id"),
	CONSTRAINT "games_game_number_check" CHECK ("games"."game_number" between 1 and 300),
	CONSTRAINT "games_status_check" CHECK ("games"."status" in ('new', 'playing', 'won', 'lost')),
	CONSTRAINT "games_attempts_used_check" CHECK ("games"."attempts_used" between 0 and 5),
	CONSTRAINT "games_points_check" CHECK ("games"."points" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "games" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ingestion_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trigger" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"counts" jsonb,
	"checks" jsonb,
	"error" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "ingestion_runs_trigger_check" CHECK ("ingestion_runs"."trigger" in ('local', 'schedule', 'manual')),
	CONSTRAINT "ingestion_runs_status_check" CHECK ("ingestion_runs"."status" in ('running', 'ok', 'failed', 'dry_run'))
);
--> statement-breakpoint
ALTER TABLE "ingestion_runs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "players" (
	"id" integer PRIMARY KEY NOT NULL,
	"team_id" integer,
	"full_name" text NOT NULL,
	"jersey_number" smallint,
	"position" text,
	"bats" text,
	"throws" text,
	"birth_date" date,
	"birth_city" text,
	"birth_region" text,
	"birth_country" text,
	"headshot_url" text,
	"active" boolean DEFAULT true NOT NULL,
	"source_hash" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "players" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "pool_players" (
	"pool_version_id" integer NOT NULL,
	"player_id" integer NOT NULL,
	"team_id" integer NOT NULL,
	"rank_in_team" smallint NOT NULL,
	"rank_score" numeric NOT NULL,
	CONSTRAINT "pool_players_pool_version_id_player_id_pk" PRIMARY KEY("pool_version_id","player_id"),
	CONSTRAINT "pool_players_rank_check" CHECK ("pool_players"."rank_in_team" between 1 and 10)
);
--> statement-breakpoint
ALTER TABLE "pool_players" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "pool_versions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pool_versions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"season" integer NOT NULL,
	"ingestion_run_id" uuid,
	"ranking_method" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	CONSTRAINT "pool_versions_status_check" CHECK ("pool_versions"."status" in ('active', 'retired'))
);
--> statement-breakpoint
ALTER TABLE "pool_versions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"display_name" text NOT NULL,
	"avatar_url" text,
	"pool_version_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_display_name_unique" UNIQUE("display_name")
);
--> statement-breakpoint
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "raw_payloads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"endpoint" text NOT NULL,
	"params" jsonb,
	"payload" jsonb NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "raw_payloads" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "teams" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"abbreviation" text NOT NULL,
	"league" text NOT NULL,
	"division" text NOT NULL,
	CONSTRAINT "teams_league_check" CHECK ("teams"."league" in ('AL', 'NL'))
);
--> statement-breakpoint
ALTER TABLE "teams" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_answer_player_id_players_id_fk" FOREIGN KEY ("answer_player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pool_players" ADD CONSTRAINT "pool_players_pool_version_id_pool_versions_id_fk" FOREIGN KEY ("pool_version_id") REFERENCES "public"."pool_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pool_players" ADD CONSTRAINT "pool_players_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pool_players" ADD CONSTRAINT "pool_players_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pool_versions" ADD CONSTRAINT "pool_versions_ingestion_run_id_ingestion_runs_id_fk" FOREIGN KEY ("ingestion_run_id") REFERENCES "public"."ingestion_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_pool_version_id_pool_versions_id_fk" FOREIGN KEY ("pool_version_id") REFERENCES "public"."pool_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raw_payloads" ADD CONSTRAINT "raw_payloads_run_id_ingestion_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."ingestion_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "games_answer_player_idx" ON "games" USING btree ("answer_player_id");--> statement-breakpoint
CREATE INDEX "players_team_id_idx" ON "players" USING btree ("team_id");--> statement-breakpoint
CREATE INDEX "players_active_name_idx" ON "players" USING btree ("active","full_name");--> statement-breakpoint
CREATE UNIQUE INDEX "pool_versions_one_active_idx" ON "pool_versions" USING btree ("status") WHERE "pool_versions"."status" = 'active';--> statement-breakpoint
CREATE INDEX "raw_payloads_run_id_idx" ON "raw_payloads" USING btree ("run_id");