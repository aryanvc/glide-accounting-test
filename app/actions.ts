"use server";

import { scoreSubmission, type ScoringResult } from "@/lib/scoring";
import { getSupabaseServer } from "@/lib/supabase/server";
import { gradeResponse } from "@/lib/ai-grading";
import { getQuestionsByIds } from "@/lib/questions";

export type ViolationType = "tab_switch" | "copy" | "paste" | "fullscreen_exit";

export interface SubmitResult extends ScoringResult {
  integrityViolated: boolean;
}

/** Per-question answer shape: Q0 has reasoning + conclusions; Q1–7 only reasoning */
export type AnswerByQuestion = Record<
  number,
  {
    reasoning: string;
    adjustedBank?: string;
    adjustedBook?: string;
    reconciles?: string;
  }
>;

export interface SubmitFullAssessmentResult {
  success: boolean;
  error?: string;
}

/** Validate answers against ordered question ids; questions are fetched to know which needs conclusions. */
async function validateAnswersByQuestion(
  answersByQuestion: AnswerByQuestion,
  questionIds: string[]
): Promise<string | null> {
  if (questionIds.length === 0) return "No questions provided.";
  const questionsMap = await getQuestionsByIds(questionIds);
  const ordered = questionIds.map((id) => questionsMap.get(id)).filter(Boolean);
  if (ordered.length !== questionIds.length) return "Invalid question ids.";
  let bankReconciliationIndex: number | null = null;
  ordered.forEach((q, i) => {
    if (q?.question_type === "bank_reconciliation") bankReconciliationIndex = i;
  });
  for (let i = 0; i < questionIds.length; i++) {
    const a = answersByQuestion[i];
    if (!a?.reasoning?.trim()) return `Question ${i + 1} is missing a response.`;
    if (i === bankReconciliationIndex) {
      if (!a.adjustedBank?.trim() || !a.adjustedBook?.trim() || !a.reconciles?.trim())
        return "Bank reconciliation question requires adjusted bank, adjusted book, and reconciles.";
    }
  }
  return null;
}

/** Final submit: validates, persists to Supabase with question_id, runs AI grading using test bank scenario. */
export async function submitFullAssessment(
  answersByQuestion: AnswerByQuestion,
  questionIds: string[],
  violations: ViolationType[] = []
): Promise<SubmitFullAssessmentResult> {
  const err = await validateAnswersByQuestion(answersByQuestion, questionIds);
  if (err) return { success: false, error: err };

  const questionsMap = await getQuestionsByIds(questionIds);
  const ordered = questionIds.map((id) => questionsMap.get(id)).filter(Boolean);
  const bankReconciliationIndex = ordered.findIndex((q) => q?.question_type === "bank_reconciliation");
  const bankReconciliationAnswer =
    bankReconciliationIndex >= 0 ? answersByQuestion[bankReconciliationIndex] : null;
  const q0Scoring =
    bankReconciliationAnswer &&
    bankReconciliationAnswer.adjustedBank != null &&
    bankReconciliationAnswer.adjustedBook != null &&
    bankReconciliationAnswer.reconciles != null
      ? scoreSubmission({
          adjustedBank: bankReconciliationAnswer.adjustedBank,
          adjustedBook: bankReconciliationAnswer.adjustedBook,
          reconciles: bankReconciliationAnswer.reconciles,
        })
      : null;

  try {
    const supabase = getSupabaseServer();
    const { data: session, error: sessionError } = await supabase
      .from("assessment_sessions")
      .insert({
        violations: violations as unknown as string[],
        q0_passed: q0Scoring?.passed ?? null,
      })
      .select("id")
      .single();

    if (sessionError || !session?.id) {
      return { success: false, error: sessionError?.message ?? "Failed to create session" };
    }

    const rows = [];
    for (let i = 0; i < questionIds.length; i++) {
      const a = answersByQuestion[i];
      const q = ordered[i];
      if (!a || !q) continue;
      const isBankRecon = q.question_type === "bank_reconciliation";
      rows.push({
        session_id: session.id,
        question_id: questionIds[i],
        question_index: i,
        reasoning: a.reasoning.trim(),
        adjusted_bank: isBankRecon ? (a.adjustedBank ?? null) : null,
        adjusted_book: isBankRecon ? (a.adjustedBook ?? null) : null,
        reconciles: isBankRecon ? (a.reconciles ?? null) : null,
      });
    }

    const { data: insertedSubmissions, error: submissionsError } = await supabase
      .from("question_submissions")
      .insert(rows)
      .select("id, question_id, question_index, reasoning");

    if (submissionsError) {
      return { success: false, error: submissionsError.message };
    }

    const hasOpenAIKey = Boolean(process.env.OPENAI_API_KEY?.trim());
    if (hasOpenAIKey && insertedSubmissions?.length) {
      const scoresByQuestionId: { id: string; score: number; feedback?: string }[] = [];
      const questionIdToScenario = new Map(
        Array.from(questionsMap.entries()).map(([id, q]) => [id, q?.scenario_and_task ?? ""])
      );
      for (const sub of insertedSubmissions) {
        const scenarioAndTask = sub.question_id
          ? questionIdToScenario.get(sub.question_id)
          : undefined;
        try {
          const result = await gradeResponse({
            scenarioAndTask: scenarioAndTask ?? undefined,
            questionIndex: scenarioAndTask ? undefined : sub.question_index,
            responseText: sub.reasoning ?? "",
          });
          scoresByQuestionId.push({
            id: sub.id,
            score: result.score,
            feedback: result.feedback,
          });
        } catch {
          // Leave ai_score/ai_feedback null for this row; continue with others
        }
      }
      for (const { id, score, feedback } of scoresByQuestionId) {
        await supabase
          .from("question_submissions")
          .update({ ai_score: score, ai_feedback: feedback ?? null })
          .eq("id", id);
      }
      const gradedScores = scoresByQuestionId.map((s) => s.score);
      const overallScore =
        gradedScores.length > 0
          ? gradedScores.reduce((a, b) => a + b, 0) / gradedScores.length
          : null;
      await supabase
        .from("assessment_sessions")
        .update({
          overall_score: overallScore,
          ai_graded_at: new Date().toISOString(),
        })
        .eq("id", session.id);
    }

    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Submission failed";
    return { success: false, error: message };
  }
}

export async function submitAssessment(
  formData: FormData,
  violations: ViolationType[] = []
): Promise<SubmitResult> {
  const questionIndex = formData.get("questionIndex");
  const integrityViolated = violations.length > 0;

  // Questions 1–7 (client message / freeform) have no auto-scoring; accept as submitted
  const freeformIndices = ["1", "2", "3", "4", "5", "6", "7"];
  if (freeformIndices.includes(questionIndex as string)) {
    return {
      passed: true,
      adjustedBankCorrect: true,
      adjustedBookCorrect: true,
      reconcilesCorrect: true,
      integrityViolated,
    };
  }

  const adjustedBank = (formData.get("adjustedBank") as string) ?? "";
  const adjustedBook = (formData.get("adjustedBook") as string) ?? "";
  const reconciles = (formData.get("reconciles") as string) ?? "";

  const scoring = scoreSubmission({
    adjustedBank,
    adjustedBook,
    reconciles,
  });

  return {
    ...scoring,
    integrityViolated,
  };
}
