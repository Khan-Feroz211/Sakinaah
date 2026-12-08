export interface AppEnv {
  databaseUrl: string;
  neonDataApiUrl: string;
  qfEnv: "prelive" | "production";
  qfClientId: string;
  qfClientSecret: string;
  qfAuthBaseUrl: string;
  qfApiBaseUrl: string;
  qafApiBaseUrl: string;
  qafApiKey: string;
  paygoodEnv: "sandbox" | "production";
  paygoodApiBaseUrl: string;
  paygoodApiKey: string;
}

function required(name: string): string {
  const val = process.env[name];
  if (!val) {
    throw new Error(`Missing required server environment variable: ${name}`);
  }
  return val;
}

export function loadEnv(): AppEnv {
  const qfEnv = process.env.QF_ENV === "production" ? "production" : "prelive";
  const paygoodEnv = process.env.PAYGOOD_ENV === "production" ? "production" : "sandbox";
  const databaseUrl = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("Missing NEON_DATABASE_URL or DATABASE_URL");
  }

  return {
    databaseUrl,
    neonDataApiUrl:
      process.env.NEON_DATA_API_URL ||
      "https://ep-dark-queen-bdixefrd.apirest.c-8.us-east-2.aws.neon.tech/neondb/rest/v1",
    qfEnv,
    qfClientId: required("QF_CLIENT_ID"),
    qfClientSecret: required("QF_CLIENT_SECRET"),
    qfAuthBaseUrl:
      qfEnv === "production"
        ? "https://oauth2.quran.foundation"
        : "https://prelive-oauth2.quran.foundation",
    qfApiBaseUrl:
      qfEnv === "production"
        ? "https://apis.quran.foundation"
        : "https://apis-prelive.quran.foundation",
    qafApiBaseUrl: process.env.QAF_API_BASE_URL || "https://api.qaf.ai/v1",
    qafApiKey: required("QAF_API_KEY"),
    paygoodEnv,
    paygoodApiBaseUrl:
      process.env.PAYGOOD_API_BASE_URL ||
      (paygoodEnv === "production"
        ? "https://api.paygood.co"
        : "https://api-sandbox.paygood.co"),
    paygoodApiKey: required("PAYGOOD_API_KEY"),
  };
}
