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
