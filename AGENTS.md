<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project: CBSE Exam Prep

A CBSE practice/self-assessment app (Next.js 16.3.5 App Router, TypeScript, Tailwind,
lucide-react icons, recharts, next-themes). Content lives in `src/`.

## Commands
- `npm run dev` — dev server on port 3000
- `npm run lint` — ESLint (must pass clean)
- `npm run build` — production build (must pass clean)

## Auth (Supabase, `@supabase/ssr`)
- Browser client: `src/lib/supabase/client.ts`. Server client: `src/lib/supabase/server.ts`.
- `src/proxy.ts` (NOT `middleware.ts` — Next 16) enforces auth: unauthenticated users
  are redirected to `/auth/login`; `/share/*` and `/` are public.
- Two sign-in methods: email/password and Google OAuth (`auth/v1/callback` PKCE exchange
  in `src/app/auth/callback/route.ts`). "Continue with Google" button in
  `src/components/GoogleButton.tsx`.
- Client-side validation (`src/lib/auth-validation.ts`): email format + 4-rule password
  (≥8 chars, upper/lowercase, digit). Forms use `noValidate` so React inline errors render.
- Profile (`src/app/(app)/profile/`): Google users get a "sign-in method" card (no app
  password); email users get a change-password form. Branch on `user.app_metadata.provider`.

## Data & storage
- Question bank is static data in `src/data/` (seeded into Supabase via `scripts/seed-db.ts`).
- Practice tests persist per-user in `localStorage` key `cbse_tests_<userId>` (module-level
  `setTestStorageNamespace` in `src/lib/test-store.ts`) and sync to Supabase `tests` /
  `test_questions` rows scoped by `user_id` (`src/lib/test-sync.ts`). Never merge across users.
- Share links: `src/lib/share.ts` (lz-string) → public `/share/[data]` page.

## Environment (.env.local — do not commit secrets)
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY` (seed script only; never in Vercel). `VERCEL_OIDC_TOKEN` is
added locally by `vercel link`.

## Deploy
- GitHub `samay-rgb/cbse-prep` (branch `master`); Vercel project
  `samayrgbs-projects/cbse-prep`. Pushing to master auto-deploys
  (`https://cbse-prep.vercel.app`). `vercel` CLI is installed globally for manual deploys.
