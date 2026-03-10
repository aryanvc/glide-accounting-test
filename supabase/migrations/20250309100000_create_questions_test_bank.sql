-- Test bank: single source of truth for assessment questions. Add, edit, reorder here.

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
  on public.questions for all
  using (true)
  with check (true);

-- Link submissions to the question they came from (nullable for existing rows).
alter table public.question_submissions
  add column if not exists question_id uuid references public.questions(id) on delete set null;

create index if not exists question_submissions_question_id on public.question_submissions(question_id);

comment on table public.questions is 'Test bank: assessment questions. Edit here to add, change, or reorder questions.';
