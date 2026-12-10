# UI (`app/ui`)

Next.js 16 App Router app with NextAuth v4 (email + password) and Tailwind CSS v4.

| Path | Purpose |
|------|---------|
| `src/app/` | Pages (`/`, `/about`, `/sign-in`, `/sign-up`, `/dashboard`), `error.tsx`, `global-error.tsx`, `not-found.tsx` |
| `src/app/api/` | Server routes: NextAuth, `register` and `me` (proxies to the API), `health` |
| `src/config/auth.ts` | NextAuth options (credentials provider calling the API) |
| `src/clients/api.ts` | Server-side `apiFetch` for the FastAPI service |
| `src/lib/server-auth.ts` | `requireServerSession()` and `getRawSessionToken()` |
| `src/proxy.ts` | Redirects signed-out visitors away from protected paths |
| `src/components/` | Header and form components |

Settings live in `app/ui/.env` (copy `.env.sample`). `API_ENDPOINT` is server-only; the browser only talks to
Next.js.

## Adding a protected page

```tsx
import { apiFetch } from "@/clients/api"
import { getRawSessionToken, requireServerSession } from "@/lib/server-auth"

export default async function Page() {
  await requireServerSession()
  const data = await apiFetch("/api/your-endpoint", { token: await getRawSessionToken() })
  // ...
}
```

Add the path to the `matcher` in `src/proxy.ts` too.

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` / `npm run start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
