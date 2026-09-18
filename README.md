# CBSE Prep — Class 12 Self-Assessment Platform

A self-assessment platform to help students prepare for CBSE Class 12 exams. Practice
chapter-wise tests, browse the question bank, and track performance analytics —
aligned to the NCERT/CBSE syllabus.

## Features

- **Question Bank** — Browse questions filtered by subject, chapter, type and
  difficulty. All questions carry model answers and explanations.
- **Test Builder** — Create custom practice tests (MCQ, Assertion-Reason, Short
  Answer, Long Answer, Numerical) with configurable difficulty, a random question
  sample (up to 25) and a countdown timer.
- **Instant Results** — MCQs and Assertion-Reason questions are auto-graded;
  model answers are shown for every question on review.
- **Math Rendering** — LaTeX in questions and solutions is rendered with KaTeX
  (inline `$…$` and display `$$…$$`).
- **Analytics** — Score progress, subject-wise and chapter-wise accuracy,
  correct-vs-incorrect breakdown with charts, and a consecutive-day practice
  streak.
- **Seeded Content** — 643 questions: English Core, Mathematics, History,
  Geography and Political Science are fully seeded with chapters; remaining CBSE
  Class 12 subjects are catalogued and ready for seeding.

## Tech Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS
- Supabase (PostgreSQL + Auth) — schema in `supabase/migrations`
- KaTeX + react-katex for math rendering
- Recharts for analytics visualisation
- Static seed-data layer (`src/data/`) with per-user test sessions in
  localStorage, synced to Supabase when configured

> **Note:** Until Supabase credentials are configured, authentication is skipped
> and test sessions are stored in the browser (localStorage). Once Supabase is
> configured, auth protection kicks in automatically.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Connecting Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run `supabase/migrations/0001_initial_schema.sql`.
3. Copy the project URL and anon key into `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

4. Restart `npm run dev`. Auth pages and per-user test persistence become active.

## Adding Questions for a New Subject

1. Add the subject to `src/data/subjects.ts` (if not present).
2. Create `src/data/<subject>-chapters.ts` listing all chapters (use stable
   string IDs).
3. Create `src/data/<subject>-questions.ts` exporting `Question[]` objects.
4. Register both in `src/lib/data.ts` (chapters + questions lookups) and in
   `scripts/seed-db.ts` so the Supabase seed stays in sync.
5. Run `npm run validate:data` to check IDs, references, answer keys and math
   delimiters before building.

Question format reference:

```ts
{
  id: "q-eng-ll-1",
  chapterId: "eng-last-lesson",
  subjectId: "english-core",
  type: "mcq", // mcq | assertion_reason | short_answer | long_answer | numerical
  difficulty: "easy", // easy | medium | hard
  text: "…",
  options: ["A", "B", "C", "D"], // required for mcq / assertion_reason
  correctAnswer: "0", // option index for MCQ/A-R
  solution: "Explanation / model answer",
  marks: 1,
  source: "e.g. NCERT / Previous Year",
}
```

Math in `text`, `options` and `solution` can use `$…$` (inline) or `$$…$$`
(display) KaTeX syntax.

## Scripts

```bash
npm run dev           # development server
npm run build         # production build
npm run start         # serve production build
npm run lint          # eslint
npm run validate:data # validate the static question bank
npm run seed:db       # seed subjects/chapters/questions into Supabase
```

## Deployment

The app is ready to deploy on [Vercel](https://vercel.com/new) (or any
platform running Next.js 16 server functions; `src/proxy.ts` replaces
middleware for auth enforcement).

### Environment variables

Set these in your hosting provider's project settings (see `.env.example`):

| Variable                        | Scope  | Purpose                                       |
| ------------------------------- | ------ | --------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | public | Supabase project URL                          |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Anon key (RLS protects the data)              |
| `SUPABASE_SERVICE_ROLE_KEY`     | server | Seed-only; never expose to the client         |

Only the two `NEXT_PUBLIC_*` values are needed at runtime. The service role
key is used solely by `npm run seed:db`.

### Production Supabase setup

1. Create a **production** Supabase project (separate from local dev).
2. Run `supabase/migrations/0001_initial_schema.sql` in the **SQL Editor**
   (or via `supabase db push`).
3. Seed the content (must be run once, against the production project):

   ```bash
   SUPABASE_URL=<prod-url> SUPABASE_SERVICE_ROLE_KEY=<prod-service-role-key> npm run seed:db
   ```

4. Configure Auth redirects: Supabase Dashboard → **Authentication → URL
   Configuration**, set **Site URL** to your Vercel domain (e.g.
   `https://your-app.vercel.app`) and add it to **Redirect URLs** so email
   links return users to the right origin.

### Vercel

1. Push this repo to GitHub and import it at https://vercel.com/new.
2. Add the two `NEXT_PUBLIC_SUPABASE_*` environment variables in **Settings →
   Environment Variables** (Build, Preview, Production).
3. Deploy. The share links (`/share/<data>`) and public landing page work
   without auth; everything else redirects to `/auth/login`.

> **Verification:** after the first deploy, register a fresh account from the
> live URL and confirm the dashboard, test creation, results, and a shared
> result link all work against the production Supabase project.