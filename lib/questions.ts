import { getSupabaseServer } from "@/lib/supabase/server";

export type QuestionType = "bank_reconciliation" | "client_message";

export interface Question {
  id: string;
  sort_order: number;
  title: string;
  scenario_and_task: string;
  question_type: QuestionType;
  created_at: string;
  updated_at: string;
}

/**
 * Fetch all questions from the test bank, ordered by sort_order.
 */
export async function getQuestions(): Promise<Question[]> {
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("questions")
    .select("id, sort_order, title, scenario_and_task, question_type, created_at, updated_at")
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Question[];
}

/**
 * Fetch questions by ids (e.g. for grading). Returns in the order of the ids array.
 */
export async function getQuestionsByIds(ids: string[]): Promise<Map<string, Question>> {
  if (ids.length === 0) return new Map();
  const supabase = getSupabaseServer();
  const { data, error } = await supabase
    .from("questions")
    .select("id, sort_order, title, scenario_and_task, question_type, created_at, updated_at")
    .in("id", ids);

  if (error) throw new Error(error.message);
  const map = new Map<string, Question>();
  for (const row of data ?? []) {
    map.set((row as Question).id, row as Question);
  }
  return map;
}
