/**
 * Neon PostgreSQL & Data API configuration.
 * Linked project: bold-butterfly-48258350 (org-autumn-poetry-40561683)
 */
export function getDatabaseConnectionString(): string {
  const url = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "Database URL not configured. Set NEON_DATABASE_URL (Replit Secrets) or DATABASE_URL (Vercel)."
    );
  }
  return url;
}

export function getNeonDataApiUrl(): string {
  return (
    process.env.NEON_DATA_API_URL ||
    "https://ep-dark-queen-bdixefrd.apirest.c-8.us-east-2.aws.neon.tech/neondb/rest/v1"
  );
}
