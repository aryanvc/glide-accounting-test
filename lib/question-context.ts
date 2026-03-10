/**
 * Server-only: scenario and task text for each assessment question.
 * Used by the AI grading module (Glide Candidate Evaluation Skill) for the user message.
 */

export interface QuestionContext {
  scenarioAndTask: string;
}

export const QUESTION_CONTEXTS: Record<number, QuestionContext> = {
  0: {
    scenarioAndTask: `Bank reconciliation problem. Figures: Bank statement ending balance $25,350; General ledger cash $24,580. Reconciling items: Outstanding checks $1,320; Deposit in transit $900; Bank service fee not recorded $70; Interest earned not recorded $40; Customer payment collected by bank not recorded $380. Task: Reconcile the account and state whether bank and book balances agree. The candidate should show their approach, calculations, and reasoning.`,
  },
  1: {
    scenarioAndTask: `Scenario: Accountant for U.S. e-commerce company. During monthly bank reconciliation they notice: bank balance is $2,450 lower than QuickBooks; Stripe processing fees were not recorded; total missing fees $2,450. Need to inform client before making adjustments. Task: Write a short message to the client explaining what the issue is, why it happened, and what action to recommend. Professional and easy for a non-accountant. 4-6 sentences.`,
  },
  2: {
    scenarioAndTask: `Scenario: Reviewing books for U.S. marketing agency during monthly close. $4,200 laptop purchase was recorded under Office Supplies in QuickBooks; laptop will be used for several years; may be classified incorrectly. Need to inform client before making changes. Task: Write a short message explaining what the issue is, why it may be incorrect, and what to recommend. Professional, non-accountant friendly. 4-6 sentences.`,
  },
  3: {
    scenarioAndTask: `Scenario: Reviewing bank transactions; $1,200 Stripe payout appears twice in QuickBooks but only once in the bank. Revenue may be overstated. Need to notify client before adjustments. Task: Write a short message explaining the issue, why it likely occurred, and recommended action. Professional, non-accountant friendly. 4-6 sentences.`,
  },
  4: {
    scenarioAndTask: `Scenario: Reviewing Shopify payouts for U.S. e-commerce client. $8,500 in Shopify payouts in the bank do not appear in QuickBooks; revenue may be understated. Want to confirm with client before recording. Task: Write a short message explaining the issue, why it may have happened, and recommended action. Professional, non-accountant friendly. 4-6 sentences.`,
  },
  5: {
    scenarioAndTask: `Scenario: Monthly expense review; $3,750 Best Buy charge on company card. Most Best Buy purchases here are under $300 for office items. Want to confirm whether this is a legitimate business expense before categorizing. Task: Write a short message explaining what you noticed, why you want clarification, and what information you need from them. Professional, non-accountant friendly. 4-6 sentences.`,
  },
  6: {
    scenarioAndTask: `Scenario: SaaS client received $12,000 upfront for 12-month subscription; entire $12,000 was recorded as revenue in the current month but service is delivered over 12 months. Want to inform client about proper accounting treatment. Task: Write a short message explaining the issue, why this treatment may not be correct, and what to recommend. Professional, non-accountant friendly. 4-6 sentences.`,
  },
  7: {
    scenarioAndTask: `Scenario: Monthly bank reconciliation; $2,100 vendor payment in QuickBooks does not yet appear on bank statement. Payment was recorded on last day of month (may explain difference). Want to confirm if this is a timing difference before completing reconciliation. Task: Write a short message explaining what you observed, why the difference might exist, and what action (if any) you recommend. Professional, non-accountant friendly. 4-6 sentences.`,
  },
};

export function getQuestionContext(questionIndex: number): QuestionContext | null {
  if (questionIndex < 0 || questionIndex > 7) return null;
  return QUESTION_CONTEXTS[questionIndex] ?? null;
}
