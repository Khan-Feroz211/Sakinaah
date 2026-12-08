import crypto from "node:crypto";
import type { AppEnv } from "../config/env";

/**
 * Server-side PayGood tokenization session flow for @paygood1/collect-react / @paygood1/collect-core.
 * Never expose PAYGOOD_API_KEY to browser or Flutter clients.
 */
export async function createPayGoodCollectSession(
  env: Pick<AppEnv, "paygoodApiBaseUrl" | "paygoodApiKey">,
  customerId: string
): Promise<{ sessionKey: string }> {
  const intentRes = await fetch(`${env.paygoodApiBaseUrl}/tokenization/intents`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.paygoodApiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({ customerId }),
  });

  if (!intentRes.ok) {
    throw new Error(`PayGood tokenization intent failed (${intentRes.status})`);
  }

  const intent = (await intentRes.json()) as { token: string };

  const sessionRes = await fetch(`${env.paygoodApiBaseUrl}/tokenization/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${intent.token}`,
      "Content-Type": "application/json",
    },
  });

  if (!sessionRes.ok) {
    throw new Error(`PayGood tokenization session failed (${sessionRes.status})`);
  }

  return (await sessionRes.json()) as { sessionKey: string };
}
