import { NextResponse } from "next/server";

import { ApiError, apiFetch } from "@/clients/api";
import type { User } from "@/types/user";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  try {
    const user = await apiFetch<User>("/api/auth/register", {
      method: "POST",
      json: body,
    });
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    if (error instanceof ApiError && error.status === 422) {
      return NextResponse.json(
        {
          error: "Enter a valid email and a password of at least 8 characters.",
        },
        { status: 422 },
      );
    }
    console.error("Registration failed while calling the API", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 502 },
    );
  }
}
