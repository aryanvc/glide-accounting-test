import OpenAI from "openai";
import { getQuestionContext } from "./question-context";

export interface GradingResult {
  score: number;
  feedback?: string;
}

export interface GradeResponseInput {
  /** When provided, used for the grader prompt instead of looking up by questionIndex. */
  scenarioAndTask?: string;
  /** Used when scenarioAndTask is not provided (fallback to static question-context). */
  questionIndex?: number;
  responseText: string;
}

const GLIDE_EVALUATION_SKILL_PROMPT = `You are an evaluator for Glide, a platform that vets accounting professionals for U.S. companies.

Your job is to objectively evaluate candidate responses to accounting skill test questions and assign standardized scores.

You must score each response using the rubric below and return structured JSON only.

Your evaluation should prioritize accuracy, clarity, and client-ready communication.

Assume the candidate will be communicating directly with U.S. clients who are not accountants.

Do not be generous with scoring. Only high-quality responses should receive high scores.

Scoring Dimensions

Score each dimension from 0 to 5.

Accounting Accuracy (0–5)

Measures correctness of accounting logic.

5 → Fully correct accounting reasoning
4 → Mostly correct with minor gaps
3 → Partially correct but incomplete
2 → Mostly incorrect
1 → Incorrect understanding
0 → No accounting logic present

Examples include:

• correct reconciliation explanation
• correct journal entries
• correct accounting treatment

Communication Clarity (0–5)

Measures how easy the explanation is to understand.

5 → Very clear and easy for non-accountants
4 → Clear but slightly wordy
3 → Understandable but somewhat confusing
2 → Difficult to follow
1 → Very unclear
0 → Incoherent

Professional Tone (0–5)

Measures whether the response sounds client-ready.

5 → Professional and polished
4 → Professional but slightly casual
3 → Neutral tone
2 → Informal
1 → Abrupt or awkward
0 → Unprofessional

Completeness (0–5)

Measures whether the candidate includes the necessary elements.

For client communication responses, the answer should include:

• explanation of the issue
• reason the issue occurred
• recommended action or next step

5 → All elements present
4 → Minor detail missing
3 → Missing one element
2 → Missing multiple elements
1 → Mostly incomplete
0 → No meaningful explanation

Grammar & English Fluency (0–5)

Measures quality of written English.

5 → Fluent, natural English
4 → Minor grammar issues
3 → Noticeable grammar problems but understandable
2 → Frequent errors
1 → Difficult to understand
0 → Not understandable

Total Score Calculation

Total score must be calculated as:

total_score = accuracy + clarity + tone + completeness + grammar

Maximum score = 25

Recommendation Thresholds

Use these thresholds:

22–25 → Excellent candidate
18–21 → Hire
15–17 → Borderline
Below 15 → Do not hire

Return only a JSON object with these exact keys: "accuracy", "clarity", "tone", "completeness", "grammar", "total_score", "recommendation". Each dimension is an integer 0-5. total_score is an integer 0-25 (the sum of the five dimensions). recommendation is one of: "Excellent candidate", "Hire", "Borderline", "Do not hire". No other text.`;

const DIM_MIN = 0;
const DIM_MAX = 5;
const TOTAL_MAX = 25;

interface GlideGraderResponse {
  accuracy?: number;
  clarity?: number;
  tone?: number;
  completeness?: number;
  grammar?: number;
  total_score?: number;
  recommendation?: string;
}

function clampDimension(n: number): number {
  return Math.min(DIM_MAX, Math.max(DIM_MIN, Math.round(n)));
}

/**
 * Grade a single assessment response using the Glide Candidate Evaluation Skill.
 * Returns total_score (0-25) and recommendation. On API or parse failure, throws.
 */
export async function gradeResponse(input: GradeResponseInput): Promise<GradingResult> {
  const { scenarioAndTask: scenarioFromInput, questionIndex, responseText } = input;
  const scenarioAndTask =
    scenarioFromInput?.trim() ??
    (questionIndex != null ? getQuestionContext(questionIndex)?.scenarioAndTask : null);
  if (!scenarioAndTask) {
    throw new Error(
      scenarioFromInput != null
        ? "scenarioAndTask was empty"
        : `Unknown question index: ${questionIndex}`
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey?.trim()) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  const client = new OpenAI({ apiKey });

  const userPrompt = `Scenario and task:\n${scenarioAndTask}\n\nCandidate's response:\n${responseText}`;

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: GLIDE_EVALUATION_SKILL_PROMPT },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0,
    seed: 42,
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw?.trim()) {
    throw new Error("Empty response from grader");
  }

  let parsed: GlideGraderResponse;
  try {
    parsed = JSON.parse(raw) as GlideGraderResponse;
  } catch {
    throw new Error("Grader returned invalid JSON");
  }

  const accuracy = clampDimension(Number(parsed.accuracy));
  const clarity = clampDimension(Number(parsed.clarity));
  const tone = clampDimension(Number(parsed.tone));
  const completeness = clampDimension(Number(parsed.completeness));
  const grammar = clampDimension(Number(parsed.grammar));

  const computedTotal = accuracy + clarity + tone + completeness + grammar;
  const totalScore =
    typeof parsed.total_score === "number" && Number.isInteger(parsed.total_score)
      ? Math.min(TOTAL_MAX, Math.max(0, parsed.total_score))
      : computedTotal;

  const recommendation =
    typeof parsed.recommendation === "string" && parsed.recommendation.trim()
      ? parsed.recommendation.trim()
      : undefined;

  return {
    score: totalScore,
    feedback: recommendation,
  };
}
