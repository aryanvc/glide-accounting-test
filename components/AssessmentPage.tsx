"use client";

import { useState, useCallback, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import { submitFullAssessment, type AnswerByQuestion, type ViolationType as ActionViolationType } from "@/app/actions";
import type { Question } from "@/lib/questions";
import { Timer } from "./Timer";
import { IntegrityMonitor, type ViolationType as MonitorViolationType } from "./IntegrityMonitor";
import { Button as CatalystButton } from "@/components/ui/button";
import { Input as CatalystInput } from "@/components/ui/input";
import { Select as CatalystSelect } from "@/components/ui/select";
import { Textarea as CatalystTextarea } from "@/components/ui/textarea";
import {
  Sidebar as CatalystSidebar,
  SidebarHeader as CatalystSidebarHeader,
  SidebarBody as CatalystSidebarBody,
  SidebarFooter as CatalystSidebarFooter,
  SidebarSection as CatalystSidebarSection,
  SidebarHeading as CatalystSidebarHeading,
  SidebarItem as CatalystSidebarItem,
  SidebarLabel as CatalystSidebarLabel,
} from "@/components/ui/sidebar";
import { SidebarLayout as CatalystSidebarLayout } from "@/components/ui/sidebar-layout";
import { Navbar as CatalystNavbar, NavbarSection as CatalystNavbarSection, NavbarSpacer as CatalystNavbarSpacer } from "@/components/ui/navbar";

/* Catalyst components are JSX (untyped); cast for TS */
const Button = CatalystButton as React.ComponentType<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { color?: string; outline?: boolean; plain?: boolean }
>;
const Input = CatalystInput as React.ComponentType<React.InputHTMLAttributes<HTMLInputElement>>;
const Select = CatalystSelect as React.ComponentType<React.SelectHTMLAttributes<HTMLSelectElement>>;
const Textarea = CatalystTextarea as React.ComponentType<
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { resizable?: boolean }
>;
const Sidebar = CatalystSidebar as React.ComponentType<React.HTMLAttributes<HTMLElement>>;
const SidebarHeader = CatalystSidebarHeader as React.ComponentType<React.HTMLAttributes<HTMLDivElement>>;
const SidebarBody = CatalystSidebarBody as React.ComponentType<React.HTMLAttributes<HTMLDivElement>>;
const SidebarSection = CatalystSidebarSection as React.ComponentType<React.HTMLAttributes<HTMLDivElement>>;
const SidebarHeading = CatalystSidebarHeading as React.ComponentType<React.HTMLAttributes<HTMLHeadingElement>>;
const SidebarItem = CatalystSidebarItem as React.ComponentType<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { current?: boolean }
>;
const SidebarLabel = CatalystSidebarLabel as React.ComponentType<React.HTMLAttributes<HTMLSpanElement>>;
const SidebarFooter = CatalystSidebarFooter as React.ComponentType<React.HTMLAttributes<HTMLDivElement>>;
const SidebarLayout = CatalystSidebarLayout as React.ComponentType<{
  navbar: React.ReactNode;
  sidebar: React.ReactNode | ((props: { collapsed: boolean }) => React.ReactNode);
  children: React.ReactNode;
}>;
const Navbar = CatalystNavbar as React.ComponentType<React.HTMLAttributes<HTMLElement>>;
const NavbarSection = CatalystNavbarSection as React.ComponentType<React.HTMLAttributes<HTMLDivElement>>;
const NavbarSpacer = CatalystNavbarSpacer as React.ComponentType<React.HTMLAttributes<HTMLDivElement>>;

function emptyAnswers(questions: Question[]): AnswerByQuestion {
  const out: AnswerByQuestion = {};
  questions.forEach((q, i) => {
    out[i] = {
      reasoning: "",
      ...(q.question_type === "bank_reconciliation" ? { adjustedBank: "", adjustedBook: "", reconciles: "" } : {}),
    };
  });
  return out;
}

export function AssessmentPage({ questions }: { questions: Question[] }) {
  const questionCount = questions.length;
  if (questionCount === 0) {
    return (
      <div className="flex min-h-svh items-center justify-center p-8 text-zinc-600 dark:text-zinc-400">
        No questions in the test bank. Run the seed script in Supabase to add questions.
      </div>
    );
  }
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answersByQuestion, setAnswersByQuestion] = useState<AnswerByQuestion>(() => emptyAnswers(questions));
  const [violations, setViolations] = useState<MonitorViolationType[]>([]);
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const setAnswer = useCallback((qIndex: number, field: keyof AnswerByQuestion[number], value: string) => {
    setAnswersByQuestion((prev) => ({
      ...prev,
      [qIndex]: { ...prev[qIndex], [field]: value },
    }));
  }, []);

  const isQuestionAnswered = useCallback(
    (i: number) => {
      const a = answersByQuestion[i];
      const q = questions[i];
      if (!a?.reasoning?.trim() || !q) return false;
      if (q.question_type === "bank_reconciliation")
        return Boolean(a.adjustedBank?.trim() && a.adjustedBook?.trim() && a.reconciles?.trim());
      return true;
    },
    [answersByQuestion, questions]
  );

  const allAnswered = useMemo(
    () => questions.every((_, i) => isQuestionAnswered(i)),
    [questions, isQuestionAnswered]
  );

  const handleFinalSubmit = useCallback(async () => {
    setSubmitError(null);
    setPending(true);
    try {
      const questionIds = questions.map((q) => q.id);
      const res = await submitFullAssessment(answersByQuestion, questionIds, violations as ActionViolationType[]);
      if (res.success) setSubmitted(true);
      else setSubmitError(res.error ?? "Submission failed.");
    } finally {
      setPending(false);
    }
  }, [answersByQuestion, questions, violations]);

  const sidebar = ({ collapsed }: { collapsed?: boolean }) =>
    collapsed ? (
      <div className="min-h-0 flex-1" aria-hidden />
    ) : (
      <Sidebar className="flex h-full min-h-0 flex-col">
        <SidebarHeader>
          <span className="text-sm font-semibold text-zinc-950 dark:text-white">Skill Verification</span>
        </SidebarHeader>
        <SidebarBody>
          <SidebarSection>
          <SidebarHeading>Questions</SidebarHeading>
          {questions.map((q, i) => (
            <SidebarItem
              key={q.id}
              current={currentQuestionIndex === i}
              onClick={() => setCurrentQuestionIndex(i)}
            >
              <SidebarLabel>
                {i + 1}. {q.title}
              </SidebarLabel>
            </SidebarItem>
          ))}
        </SidebarSection>
        </SidebarBody>
        {!submitted && (
          <>
            <div
              role="alert"
              className="mx-2 mb-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 shadow-sm dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
            >
              This assessment monitors copy/paste attempts, tab switching, and other suspicious behaviors. Please complete all responses independently.
            </div>
            <SidebarFooter className="mt-auto">
            {submitError && (
              <p className="mb-2 text-xs text-red-600 dark:text-red-400" role="alert">
                {submitError}
              </p>
            )}
            {allAnswered ? (
              <>
                <p className="mb-2 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  Submitting will confirm all answers are final.
                </p>
                <Button
                  type="button"
                  color="dark/zinc"
                  disabled={pending}
                  onClick={handleFinalSubmit}
                  className="w-full rounded-lg shadow-sm text-xs py-1.5"
                >
                  {pending ? "Submitting…" : "Submit"}
                </Button>
              </>
            ) : (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Complete all {questionCount} questions to submit.
              </p>
            )}
            </SidebarFooter>
          </>
        )}
      </Sidebar>
    );

  const navbar = (
    <Navbar>
      <NavbarSection>
        <span className="text-base font-semibold text-zinc-950 dark:text-white">
          Glide — Skill Verification
        </span>
      </NavbarSection>
      <NavbarSpacer />
      <NavbarSection>
        <Timer />
      </NavbarSection>
    </Navbar>
  );

  return (
    <SidebarLayout navbar={navbar} sidebar={sidebar}>
      <div className="mx-auto max-w-2xl">
        {submitted ? (
          <section
            className="mt-6 rounded-xl border border-zinc-950/10 bg-green-50/50 p-6 dark:border-white/10 dark:bg-green-950/20"
            aria-live="polite"
          >
            <p className="text-base/6 font-medium text-zinc-950 sm:text-sm/6 dark:text-white">
              Thank you — your responses have been submitted and will be reviewed.
            </p>
          </section>
        ) : (
          <>
            <p className="mt-1 text-base/6 text-zinc-600 sm:text-sm/6 dark:text-zinc-400">
              Welcome to the next stage of the process — in this section, you&apos;ll perform real-world
              accounting tasks showcasing your strengths.
            </p>

            <div className="mt-6">
              <IntegrityMonitor onViolationsChange={setViolations} hideMessage />
            </div>

            <hr className="my-6 w-full border-t border-zinc-950/10 dark:border-white/10" />

            {/* Question content — varies by question */}
            <section
          className="rounded-lg border border-zinc-950/10 bg-white shadow-sm dark:border-white/10 dark:bg-white/5"
          aria-labelledby="problem-heading"
        >
          <div className="p-4 sm:p-6">
            {(() => {
              const q = questions[currentQuestionIndex];
              if (!q) return null;
              const isProblem = q.question_type === "bank_reconciliation";
              const baseClass = "text-base/6 text-zinc-600 sm:text-sm/6 dark:text-zinc-400";
              return (
                <>
                  <h2
                    id="problem-heading"
                    className="text-base/7 font-semibold text-zinc-950 sm:text-sm/6 dark:text-white"
                  >
                    {isProblem ? "Problem" : "Scenario"}
                  </h2>
                  <div className={`mt-2 ${baseClass}`}>
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => <p className="mt-2 first:mt-0">{children}</p>,
                        ul: ({ children }) => <ul className="mt-2 list-inside list-disc">{children}</ul>,
                        ol: ({ children }) => <ol className="mt-2 list-inside list-decimal">{children}</ol>,
                        li: ({ children }) => <li className="mt-0.5">{children}</li>,
                        h2: ({ children }) => <h3 className="mt-4 text-base/7 font-semibold text-zinc-950 sm:text-sm/6 dark:text-white">{children}</h3>,
                        h3: ({ children }) => <h3 className="mt-4 text-base/7 font-semibold text-zinc-950 sm:text-sm/6 dark:text-white">{children}</h3>,
                        strong: ({ children }) => <strong className="font-semibold text-zinc-950 dark:text-white">{children}</strong>,
                      }}
                    >
                      {q.scenario_and_task}
                    </ReactMarkdown>
                  </div>
                </>
              );
            })()}
          </div>
        </section>

            {/* Answer inputs (controlled, no form submit) */}
            <div className="mt-6 space-y-8">
              <section
                className="rounded-xl border border-zinc-950/10 bg-white shadow-sm dark:border-white/10 dark:bg-white/5"
                aria-labelledby="answer-heading"
              >
                <div className="p-4 sm:p-6">
                  <h2
                    id="answer-heading"
                    className="text-base/7 font-semibold text-zinc-950 sm:text-sm/6 dark:text-white"
                  >
                    Your answer
                  </h2>
                  {questions[currentQuestionIndex]?.question_type === "bank_reconciliation" ? (
                    <>
                      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Explain your approach and show your work. Include your calculations and reasoning so we can see how you think.
                      </p>
                      <div className="mt-4">
                        <Textarea
                          id={`reasoning-${currentQuestionIndex}`}
                          placeholder="Walk through your reconciliation steps and calculations. Then state your final adjusted bank balance, adjusted book balance, and whether the account reconciles."
                          rows={12}
                          className="min-h-[280px] w-full resize-y"
                          resizable
                          value={answersByQuestion[currentQuestionIndex]?.reasoning ?? ""}
                          onChange={(e) => setAnswer(currentQuestionIndex, "reasoning", e.target.value)}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Draft your message to the client below. Keep it professional and clear (4–6 sentences).
                      </p>
                      <div className="mt-4">
                        <Textarea
                          id={`reasoning-${currentQuestionIndex}`}
                          placeholder="Write your message to the client explaining the issue, why it happened, and what you recommend."
                          rows={10}
                          className="min-h-[240px] w-full resize-y"
                          resizable
                          value={answersByQuestion[currentQuestionIndex]?.reasoning ?? ""}
                          onChange={(e) => setAnswer(currentQuestionIndex, "reasoning", e.target.value)}
                        />
                      </div>
                    </>
                  )}
                </div>
              </section>

              {questions[currentQuestionIndex]?.question_type === "bank_reconciliation" && (
                <section
                  className="rounded-xl border border-zinc-950/10 bg-zinc-50/50 p-4 sm:p-6 dark:border-white/10 dark:bg-white/5"
                  aria-labelledby="conclusions-heading"
                >
                  <h2
                    id="conclusions-heading"
                    className="text-base/7 font-semibold text-zinc-950 sm:text-sm/6 dark:text-white"
                  >
                    Your conclusions
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    Summarize your final numbers below.
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    <div className="space-y-2">
                      <label htmlFor="adjustedBank" className="block text-sm/6 font-medium text-zinc-950 dark:text-white">
                        Adjusted bank balance ($)
                      </label>
                      <Input
                        id="adjustedBank"
                        type="text"
                        placeholder="e.g. 24930"
                        value={answersByQuestion[currentQuestionIndex]?.adjustedBank ?? ""}
                        onChange={(e) => setAnswer(currentQuestionIndex, "adjustedBank", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="adjustedBook" className="block text-sm/6 font-medium text-zinc-950 dark:text-white">
                        Adjusted book balance ($)
                      </label>
                      <Input
                        id="adjustedBook"
                        type="text"
                        placeholder="e.g. 24930"
                        value={answersByQuestion[currentQuestionIndex]?.adjustedBook ?? ""}
                        onChange={(e) => setAnswer(currentQuestionIndex, "adjustedBook", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="reconciles" className="block text-sm/6 font-medium text-zinc-950 dark:text-white">
                        Reconciles?
                      </label>
                      <Select
                        id="reconciles"
                        value={answersByQuestion[currentQuestionIndex]?.reconciles ?? ""}
                        onChange={(e) => setAnswer(currentQuestionIndex, "reconciles", e.target.value)}
                      >
                        <option value="">Select</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </Select>
                    </div>
                  </div>
                </section>
              )}
            </div>
          </>
        )}
      </div>
    </SidebarLayout>
  );
}
