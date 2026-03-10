-- Run in Supabase SQL Editor to add AI grading columns. Safe for existing data.

-- Per-question AI score (1-5 or 0-100) and optional short feedback.
alter table public.question_submissions
  add column if not exists ai_score smallint,
  add column if not exists ai_feedback text;

-- Session-level overall score and when AI grading completed.
alter table public.assessment_sessions
  add column if not exists overall_score numeric(5,2),
  add column if not exists ai_graded_at timestamptz;

comment on column public.question_submissions.ai_score is 'AI-assigned score (e.g. 1-5); null until grading runs';
comment on column public.question_submissions.ai_feedback is 'Optional one-line AI rationale';
comment on column public.assessment_sessions.overall_score is 'Aggregate of question ai_scores (e.g. average)';
comment on column public.assessment_sessions.ai_graded_at is 'When AI grading completed for this session';
