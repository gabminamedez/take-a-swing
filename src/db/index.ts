import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

// Server-only Drizzle client (direct Postgres connection, bypasses RLS).
// Cached on globalThis so dev hot reloads don't leak connections.
const globalForDb = globalThis as unknown as { __tasSql?: ReturnType<typeof postgres> };

function client() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return (globalForDb.__tasSql ??= postgres(url, { max: 5, prepare: false }));
}

export function getDb() {
  return drizzle(client(), { schema });
}

export type AppDb = ReturnType<typeof getDb>;
