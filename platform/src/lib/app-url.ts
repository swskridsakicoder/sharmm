const fallback = "http://localhost:3000";

export function appUrl(): string {
  const explicit = process.env.APP_URL?.trim().replace(/\/$/, "");
  if (explicit) return explicit;
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim().replace(/\/$/, "");
  if (production) return `https://${production}`;
  const deployment = process.env.VERCEL_URL?.trim().replace(/\/$/, "");
  if (deployment) return `https://${deployment}`;
  return fallback;
}
