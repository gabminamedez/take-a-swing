# Take a Swing

Baseball Wordle: five swings to name the mystery MLB player. Next.js (App Router, TypeScript strict), Tailwind v4, shadcn/ui, Supabase Auth (email + password).

## Setup

```bash
nvm use            # Node 24 (.nvmrc)
pnpm install
cp .env.example .env.local   # fill in Supabase values
pnpm dev
```

### Supabase Auth

1. Create a Supabase dev project; copy the URL and anon key into `.env.local`.
2. Authentication > Sign In / Providers > Email is on by default. For quick local testing, turn off "Confirm email" so sign-up logs you straight in. If you leave it on, the confirmation link redirects to `/auth/callback`.
3. Authentication > URL Configuration: set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to the Redirect URLs.

## Commands

| Command          | What it does           |
| ---------------- | ---------------------- |
| `pnpm dev`       | Dev server             |
| `pnpm build`     | Production build       |
| `pnpm typecheck` | TypeScript check       |
| `pnpm lint`      | ESLint                 |
| `pnpm db:generate` | Generate a Drizzle migration from `src/db/schema.ts` |
| `pnpm db:migrate`  | Apply migrations in `drizzle/` to `DATABASE_URL` |

## MLB data pipeline

`pnpm etl` runs extract → transform → load against `DATABASE_URL`; `pnpm etl --dry-run` does everything except commit (the load transaction is rolled back). Optional `--trigger=schedule|manual`.

- **Extract:** 4 bulk Stats API calls (teams, 2026 players, season hitting + pitching stats), plus team roster reads only to fill missing jersey numbers. Raw JSON lands in `raw_payloads`.
- **Rank:** top 10 per team by `rank_score` = plate appearances (hitters) or batters faced (pitchers); two-way players use the larger.
- **Load:** upserts keyed on MLB ids, change detection via `source_hash`; a new `pool_versions` row is created only if the 300-player selection changes.
- **Gate:** 30 teams × 10 pool players, no duplicates, no null required fields, jersey numbers resolved. Any failure rolls back and is logged in `ingestion_runs`.
