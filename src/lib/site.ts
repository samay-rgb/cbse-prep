export const SITE_NAME = "CBSE Prep";

// Resolve the canonical origin: explicit env override wins, then the active
// Vercel deployment, then the production domain.
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (explicit) return explicit;
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl}`;
  return "https://cbse-prep.vercel.app";
}

export const SITE_URL = resolveSiteUrl();

export const SITE_DESCRIPTION =
  "CBSE Class 12 self-assessment platform — chapter-wise practice tests, NCERT-aligned questions and detailed performance analytics for every subject.";