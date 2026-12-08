import type { AppEnv } from "../config/env";

interface TokenCache {
  accessToken: string;
  expiresAtMs: number;
}

let cachedToken: TokenCache | null = null;

/**
 * Requests an OAuth2 Client Credentials access token from Quran Foundation.
 * New Backend/server apps use granular read scopes (e.g. "content.quran.read").
 */
export async function getQuranFoundationToken(
  env: Pick<AppEnv, "qfAuthBaseUrl" | "qfClientId" | "qfClientSecret">,
  scopes: string[] = ["content.quran.read", "content.translations.read"]
): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAtMs - 60_000) {
    return cachedToken.accessToken;
  }

  const basicAuth = Buffer.from(`${env.qfClientId}:${env.qfClientSecret}`).toString("base64");
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    scope: scopes.join(" "),
  });

  const res = await fetch(`${env.qfAuthBaseUrl}/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!res.ok) {
    throw new Error(`Quran Foundation token request failed (${res.status})`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + data.expires_in * 1000,
  };
  return cachedToken.accessToken;
}
