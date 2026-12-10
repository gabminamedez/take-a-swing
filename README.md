# Take a Swing

**Take a Swing** is a baseball Wordle. Every game hides one mystery MLB player, and you get five at-bats to name them. Each guess comes back as a row of colored tiles (team, league, division, position, bats, throws, jersey number, birthplace, age) that tell you how close you are.

- It's built for casual baseball fans and for people who are just learning the sport. Sample players and one-tap random guesses keep newcomers from getting stuck.
- Every user plays through their own shuffled run of 300 games, and the leaderboard ranks everyone on the points they earn.
- The player data comes from the live MLB Stats API through an idempotent ETL pipeline, so the game stays current without hand-curated data.

**Access the deployed app:** https://take-a-swing.vercel.app

## Tech stack

| Layer       | Choice                                                                              |
| ----------- | ----------------------------------------------------------------------------------- |
| Framework   | Next.js 16 (App Router, Server Actions), React 19, TypeScript (strict)              |
| UI          | Tailwind CSS v4, shadcn/ui, lucide-react                                            |
| Auth        | Supabase Auth (email + password)                                                    |
| Database    | Supabase Postgres, accessed server-side with Drizzle ORM (migrations in `drizzle/`) |
| Validation  | Zod                                                                                 |
| Data source | MLB Stats API                                                                       |
| ETL         | TypeScript CLI (`tsx src/etl/index.ts`)                                             |
| Hosting     | Vercel                                                                              |
| Tooling     | pnpm, Node 24, ESLint                                                               |

## Architecture

```mermaid
flowchart LR
    MLB[MLB Stats API] -->|extract| ETL[ETL CLI<br/>pnpm etl]
    ETL -->|raw JSON| RAW[(raw_payloads)]
    ETL -->|validated upsert| DB[(Supabase Postgres)]
    ETL -->|run log| RUNS[(ingestion_runs)]
    DB --- POOL[(pool_versions<br/>300-player pool)]

    Browser[Browser] -->|sign in| AUTH[Supabase Auth]
    Browser -->|Server Actions| APP[Next.js on Vercel]
    APP -->|Drizzle| DB
    APP -->|session cookie| AUTH
```

The browser never sees the answer. Guesses go through Server Actions that load both players, run the pure feedback engine in `src/lib/engine/` and store the result, and the answer is only returned once the game is over. Row Level Security is on with no client policies, so all reads and writes go through the server.

## Running locally

Prerequisites: Node 24 (`nvm use` reads `.nvmrc`) and pnpm.

```bash
pnpm install
cp .env.example .env.local   # then fill it in (see below)
pnpm db:migrate              # apply migrations in drizzle/ to DATABASE_URL
pnpm etl                     # load teams, players and the 300-player pool
pnpm dev                     # http://localhost:3000
```

**Secrets:** the real values for `.env.local` (Supabase URL, anon key and database URL) will be shared separately in a file, so you don't need to create your own Supabase project. Drop that file in the repo root as `.env.local`, then run the commands above. The variables are:

| Variable                        | Purpose                                                                  |
| ------------------------------- | ------------------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase project URL                                                     |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key                                                        |
| `DATABASE_URL`                  | Postgres connection string (session pooler), used by Drizzle and the ETL |
| `ANTHROPIC_API_KEY`             | Reserved for the AI scouting report (not used yet)                       |

Other commands: `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm db:generate` (new migration from `src/db/schema.ts`).

## How the game works

- **Games:** each user gets 300 games, one per player in the answer pool, dealt in a per-user shuffled order the first time they sign in. **Game 1 is always Shohei Ohtani**, so everyone starts on the same recognisable player; the rest are shuffled.
- **At-bats:** five guesses per game. You can search any active MLB player, and the same player can't be guessed twice in a game.
- **Feedback tiles:** every guess is compared to the answer on nine attributes.

| Attribute         | Hit                                | Close                                     | Miss                      |
| ----------------- | ---------------------------------- | ----------------------------------------- | ------------------------- |
| Team              | same team                          | n/a                                       | different team            |
| League / Division | same                               | n/a                                       | different                 |
| Position          | same position                      | same group (IF, OF, P, C/DH)              | other                     |
| Bats              | same                               | either side is a switch hitter            | other                     |
| Throws            | same                               | n/a                                       | other                     |
| Jersey number     | exact                              | within 5, with a higher/lower arrow       | farther away (arrow kept) |
| Birthplace        | same country and same state/region | same country                              | different country         |
| Age               | exact                              | within 2 years, with a higher/lower arrow | farther away (arrow kept) |

- **Scoring:** the earlier you solve it, the more you earn. Home run (guess 1) 100, Triple 60, Double 40, Single 25, Infield single (guess 5) 10, Struck out 0.
- **Leaderboard:** rank by Total points, Points per game, Win %, or Homers (first-guess solves). Rate stats need at least 5 completed games. Ties break on more games completed, then whoever got there first.

## Data pipeline

`pnpm etl` runs extract, transform and load against `DATABASE_URL`. `pnpm etl --dry-run` does everything except commit (the load transaction is rolled back), and `--trigger=schedule|manual` tags the run in the log.

- **Extract:** four bulk Stats API calls (teams, 2026 players, season hitting stats, season pitching stats), plus team roster reads only to fill in missing jersey numbers. The raw JSON is saved to `raw_payloads` for every run.
- **Transform:** normalise players and teams, then rank candidates per team. The top 10 per team by `rank_score` form the pool, where `rank_score` is plate appearances for hitters or batters faced for pitchers (two-way players use the larger).
- **Load:** upserts keyed on MLB ids, with change detection through a `source_hash`, so re-running the ETL is idempotent and unchanged rows are left alone.
- **Quality checks:** the load aborts and rolls back if any check fails: 30 teams, 30 × 10 pool players, no duplicates, no nulls in required fields, and jersey numbers resolved. Every run, passed or failed, is recorded in `ingestion_runs`.
- **Pool versioning:** the 300-player answer pool is stored as a versioned `pool_versions` row. A new version is created only when the selection actually changes, and users are tied to the version they started on, so their game order never shifts under them.

## Status

**Working**

- Email + password sign-up and sign-in
- MLB ETL with quality gates, run logging and pool versioning
- Per-user shuffled games, with Shohei Ohtani as game 1
- Game room with player search, tile feedback, scoring tiers and a result banner
- Leaderboard with four stats

**Not done yet**

- **AI scouting report.** This is the only missing feature. The plan is a server-side Claude call (Haiku) that gives a hint when you are running low on at-bats; `ANTHROPIC_API_KEY` is already in `.env.example` for it.
- No automated tests and no demo video yet.

**Next**

- Ship the scouting report, add unit tests for the feedback engine and scoring, and schedule the ETL weekly with GitHub Actions.
