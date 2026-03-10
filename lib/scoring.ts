/**
 * Scoring logic for the bank reconciliation assessment.
 * Correct answers from Spec.md.
 */

const CORRECT_ADJUSTED_BANK = 24930;
const CORRECT_ADJUSTED_BOOK = 24930;
const CORRECT_RECONCILES = true;

function parseCurrency(value: string): number {
  const cleaned = value.replace(/[$,\s]/g, "");
  return parseFloat(cleaned) || 0;
}

function parseReconciles(value: string): boolean {
  const v = value.trim().toLowerCase();
  return v === "yes" || v === "true" || v === "y" || v === "1";
}

export interface SubmissionAnswers {
  adjustedBank: string;
  adjustedBook: string;
  reconciles: string;
}

export interface ScoringResult {
  passed: boolean;
  adjustedBankCorrect: boolean;
  adjustedBookCorrect: boolean;
  reconcilesCorrect: boolean;
}

export function scoreSubmission(answers: SubmissionAnswers): ScoringResult {
  const adjustedBank = parseCurrency(answers.adjustedBank);
  const adjustedBook = parseCurrency(answers.adjustedBook);
  const reconciles = parseReconciles(answers.reconciles);

  const adjustedBankCorrect = adjustedBank === CORRECT_ADJUSTED_BANK;
  const adjustedBookCorrect = adjustedBook === CORRECT_ADJUSTED_BOOK;
  const reconcilesCorrect = reconciles === CORRECT_RECONCILES;

  return {
    passed: adjustedBankCorrect && adjustedBookCorrect && reconcilesCorrect,
    adjustedBankCorrect,
    adjustedBookCorrect,
    reconcilesCorrect,
  };
}
