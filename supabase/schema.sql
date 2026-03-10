-- Run this in Supabase Dashboard → SQL Editor to create tables for assessment persistence.

-- Test bank: questions (add, edit, reorder here). See supabase/migrations and seed_questions.sql.
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  sort_order smallint not null,
  title text not null,
  scenario_and_task text not null,
  question_type text not null check (question_type in ('bank_reconciliation', 'client_message')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists questions_sort_order on public.questions(sort_order);
alter table public.questions enable row level security;
create policy "Service role full access questions"
  on public.questions for all using (true) with check (true);

-- One row per full assessment submit (8 questions).
create table if not exists public.assessment_sessions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  violations text[] not null default '{}',
  q0_passed boolean,
  overall_score numeric(5,2),
  ai_graded_at timestamptz
);

-- One row per question per session (8 rows per assessment).
create table if not exists public.question_submissions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.assessment_sessions(id) on delete cascade,
  question_index smallint not null check (question_index >= 0 and question_index <= 7),
  reasoning text not null,
  adjusted_bank text,
  adjusted_book text,
  reconciles text,
  ai_score smallint,
  ai_feedback text,
  question_id uuid references public.questions(id) on delete set null
);

create index if not exists question_submissions_session_id on public.question_submissions(session_id);
create index if not exists question_submissions_question_id on public.question_submissions(question_id);

-- Allow server (service_role) to insert; optionally enable RLS and add policies if you use anon key.
alter table public.assessment_sessions enable row level security;
alter table public.question_submissions enable row level security;

-- Policy: allow all for service_role; anon can insert if you use anon key from server.
create policy "Service role full access assessment_sessions"
  on public.assessment_sessions for all
  using (true)
  with check (true);

create policy "Service role full access question_submissions"
  on public.question_submissions for all
  using (true)
  with check (true);
