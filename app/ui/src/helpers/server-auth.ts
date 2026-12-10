import "server-only";

import { getServerSession } from "next-auth";
import { getToken } from "next-auth/jwt";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { authOptions } from "@/config/auth";

/** The current session, or a redirect to sign-in. Use at the top of protected server components. */
export async function requireServerSession({
  redirectTo = "/sign-in",
}: { redirectTo?: string } = {}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect(redirectTo);
  return session;
}

/** The raw (encrypted) NextAuth token, for forwarding to the API from server components. */
export async function getRawSessionToken(): Promise<string | null> {
  const req = { cookies: await cookies(), headers: await headers() };
  return getToken({
    req: req as unknown as Parameters<typeof getToken>[0]["req"],
    raw: true,
  });
}
