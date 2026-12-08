import type { AppEnv } from "../config/env";

/**
 * Server-side client for Qaf API v1 (https://api.qaf.ai/v1).
 * Account-wide limit: 60 requests/minute across all keys.
 */
export async function qafRequest<T>(
  env: Pick<AppEnv, "qafApiBaseUrl" | "qafApiKey">,
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${env.qafApiBaseUrl}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.qafApiKey}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });

  if (res.status === 429) {
    const retryAfter = res.headers.get("retry-after") || "60";
    throw new Error(`Qaf API rate limit reached (60 req/min). Retry after ${retryAfter}s.`);
  }

  if (!res.ok) {
    throw new Error(`Qaf API request failed (${res.status})`);
  }

  return (await res.json()) as T;
}
