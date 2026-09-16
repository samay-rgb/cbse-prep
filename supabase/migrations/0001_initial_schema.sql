-- CBSE Self-Assessment Platform Database Schema
-- Uses the app's stable string IDs (e.g. "english-core", "eng-last-lesson",
-- "q-eng-ll-1") as primary keys so seeded content maps 1:1 with src/data.

-- Subjects
create table if not exists public.subjects (
  id text primary key,
  code text not null unique,
  name text not null,
  stream text not null,
  description text,
  icon text,
  created_at timestamptz default now()
);

-- Chapters
create table if not exists public.chapters (
  id text primary key,
  subject_id text references public.subjects(id) on delete cascade not null,
  name text not null,
  description text,
  "order" integer default 0,
  created_at timestamptz default now()
);

-- Questions
create table if not exists public.questions (
  id text primary key,
  chapter_id text references public.chapters(id) on delete cascade not null,
  subject_id text references public.subjects(id) on delete cascade not null,
  type text not null check (type in ('mcq', 'assertion_reason', 'short_answer', 'long_answer', 'numerical')),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  text text not null,
  options jsonb,
  correct_answer text,
  solution text,
  marks integer default 1,
  source text,
  created_at timestamptz default now()
);

-- Tests (one row per test session; client_id mirrors localStorage storage id)
create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  client_id text not null,
  title text not null,
  subject_id text references public.subjects(id),
  duration_minutes integer default 60,
  total_marks integer default 0,
  status text default 'in_progress' check (status in ('in_progress', 'completed')),
  started_at timestamptz default now(),
  completed_at timestamptz,
  score integer,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, client_id)
);

-- Test questions (the exact questions included in a test session)
create table if not exists public.test_questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid references public.tests(id) on delete cascade not null,
  question_id text references public.questions(id) on delete cascade not null,
  "order" integer default 0,
  user_answer text,
  is_correct boolean,
  score integer default 0
);

-- Bookmarks
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  question_id text references public.questions(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique (user_id, question_id)
);

-- Indexes for performance
create index if not exists idx_questions_subject on public.questions(subject_id);
create index if not exists idx_questions_chapter on public.questions(chapter_id);
create index if not exists idx_questions_type on public.questions(type);
create index if not exists idx_questions_difficulty on public.questions(difficulty);
create index if not exists idx_chapters_subject on public.chapters(subject_id);
create index if not exists idx_tests_user on public.tests(user_id);
create index if not exists idx_test_questions_test on public.test_questions(test_id);

-- Row Level Security
alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.questions enable row level security;
alter table public.tests enable row level security;
alter table public.test_questions enable row level security;
alter table public.bookmarks enable row level security;

-- Subjects, chapters, questions are public read-only
create policy "Public read subjects" on public.subjects for select using (true);
create policy "Public read chapters" on public.chapters for select using (true);
create policy "Public read questions" on public.questions for select using (true);

-- Tests are per-user
create policy "Users read own tests" on public.tests for select using (auth.uid() = user_id);
create policy "Users insert tests" on public.tests for insert with check (auth.uid() = user_id);
create policy "Users update own tests" on public.tests for update using (auth.uid() = user_id);
create policy "Users delete own tests" on public.tests for delete using (auth.uid() = user_id);

create policy "Users read own test questions" on public.test_questions for select using (
  exists (select 1 from public.tests t where t.id = test_id and t.user_id = auth.uid())
);
create policy "Users insert test questions" on public.test_questions for insert with check (
  exists (select 1 from public.tests t where t.id = test_id and t.user_id = auth.uid())
);
create policy "Users update own test questions" on public.test_questions for update using (
  exists (select 1 from public.tests t where t.id = test_id and t.user_id = auth.uid())
);
create policy "Users delete own test questions" on public.test_questions for delete using (
  exists (select 1 from public.tests t where t.id = test_id and t.user_id = auth.uid())
);

-- Bookmarks are per-user
create policy "Users read own bookmarks" on public.bookmarks for select using (auth.uid() = user_id);
create policy "Users insert bookmarks" on public.bookmarks for insert with check (auth.uid() = user_id);
create policy "Users delete own bookmarks" on public.bookmarks for delete using (auth.uid() = user_id);