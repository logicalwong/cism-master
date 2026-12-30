-- CISM Master — Daily Revision Studio
-- Phase 3: Postgres Schema + Strict Row-Level Security (RLS)
-- Safe to apply via Supabase MCP `apply_migration` or Supabase Dashboard SQL Editor.

-- 1. Profiles & Study Streak
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  streak_count integer not null default 0 check (streak_count >= 0),
  streak_last_day date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Practice Answers (confidence + blind-spot tracking)
create table if not exists public.user_answers (
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  selected_option smallint not null check (selected_option between 0 and 3),
  is_correct boolean not null,
  confidence text not null check (confidence in ('low', 'med', 'high')),
  answered_day date not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

-- 3. Flagged Questions for Review
create table if not exists public.user_flags (
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

-- 4. Flashcard Mastery Progress
create table if not exists public.flashcard_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  flashcard_id text not null,
  status text not null check (status in ('review', 'mastered')),
  updated_at timestamptz not null default now(),
  primary key (user_id, flashcard_id)
);

-- 5. Timed Mock Exam History (decoupled from Practice confidence records)
create table if not exists public.mock_exams (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  total_questions integer not null check (total_questions > 0),
  correct_count integer not null check (correct_count >= 0),
  score_pct smallint not null check (score_pct between 0 and 100),
  by_domain jsonb not null,
  items jsonb,
  completed_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 6. User Custom & AI-Saved Questions
create table if not exists public.custom_questions (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  domain smallint not null check (domain between 1 and 4),
  topic text not null,
  question_text text not null,
  options jsonb not null,
  correct_answer smallint not null check (correct_answer between 0 and 3),
  why_right text not null,
  why_wrong jsonb not null default '[]'::jsonb,
  source text not null default 'custom' check (source in ('custom', 'ai')),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Supporting indexes for fast sorted queries
create index if not exists idx_user_answers_user_day
  on public.user_answers (user_id, answered_day desc);

create index if not exists idx_mock_exams_user_completed
  on public.mock_exams (user_id, completed_at desc);

create index if not exists idx_custom_questions_user_created
  on public.custom_questions (user_id, created_at desc);

-- Explicit role grants (authenticated only; anon has no access to user study data)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.user_answers to authenticated;
grant select, insert, update, delete on table public.user_flags to authenticated;
grant select, insert, update, delete on table public.flashcard_progress to authenticated;
grant select, insert, update, delete on table public.mock_exams to authenticated;
grant select, insert, update, delete on table public.custom_questions to authenticated;

revoke all on table public.profiles from anon;
revoke all on table public.user_answers from anon;
revoke all on table public.user_flags from anon;
revoke all on table public.flashcard_progress from anon;
revoke all on table public.mock_exams from anon;
revoke all on table public.custom_questions from anon;

-- Enable Row-Level Security on every table
alter table public.profiles enable row level security;
alter table public.user_answers enable row level security;
alter table public.user_flags enable row level security;
alter table public.flashcard_progress enable row level security;
alter table public.mock_exams enable row level security;
alter table public.custom_questions enable row level security;

-- RLS Policies: profiles
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "profiles_delete_own" on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- RLS Policies: user_answers
create policy "user_answers_select_own" on public.user_answers
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_answers_insert_own" on public.user_answers
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_answers_update_own" on public.user_answers
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_answers_delete_own" on public.user_answers
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- RLS Policies: user_flags
create policy "user_flags_select_own" on public.user_flags
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_flags_insert_own" on public.user_flags
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_flags_delete_own" on public.user_flags
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- RLS Policies: flashcard_progress
create policy "flashcard_progress_select_own" on public.flashcard_progress
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "flashcard_progress_insert_own" on public.flashcard_progress
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "flashcard_progress_update_own" on public.flashcard_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "flashcard_progress_delete_own" on public.flashcard_progress
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- RLS Policies: mock_exams
create policy "mock_exams_select_own" on public.mock_exams
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "mock_exams_insert_own" on public.mock_exams
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "mock_exams_update_own" on public.mock_exams
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "mock_exams_delete_own" on public.mock_exams
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- RLS Policies: custom_questions
create policy "custom_questions_select_own" on public.custom_questions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "custom_questions_insert_own" on public.custom_questions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "custom_questions_update_own" on public.custom_questions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "custom_questions_delete_own" on public.custom_questions
  for delete to authenticated
  using ((select auth.uid()) = user_id);
