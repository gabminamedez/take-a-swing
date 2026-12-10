import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

import { ApiError, apiFetch } from "@/clients/api";
import type { User } from "@/types/user";

export async function GET(request: NextRequest) {
  const token = await getToken({ req: request, raw: true });
  if (!token)
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  try {
    const user = await apiFetch<User>("/api/users/me", { token });
    return NextResponse.json(user);
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 502;
    return NextResponse.json(
      { error: "Could not load the current user" },
      { status },
    );
  }
}
