import "server-only";

const API_ENDPOINT = (
  process.env.API_ENDPOINT ?? "http://localhost:8000"
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(status: number, detail: unknown) {
    super(
      typeof detail === "string" ? detail : `API request failed (${status})`,
    );
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

type ApiFetchOptions = Omit<RequestInit, "body"> & {
  /** Raw NextAuth session token, forwarded so the API can identify the user. */
  token?: string | null;
  json?: unknown;
};

export async function apiFetch<T>(
  path: string,
  { token, json, headers, ...init }: ApiFetchOptions = {},
): Promise<T> {
  const requestHeaders = new Headers(headers);
  if (json !== undefined)
    requestHeaders.set("Content-Type", "application/json");
  if (token) requestHeaders.set("Token", token);

  const response = await fetch(`${API_ENDPOINT}${path}`, {
    ...init,
    headers: requestHeaders,
    body: json !== undefined ? JSON.stringify(json) : undefined,
    cache: "no-store",
  });

  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const detail =
      typeof body === "object" && body !== null && "detail" in body
        ? body.detail
        : body;
    throw new ApiError(response.status, detail);
  }
  return body as T;
}
