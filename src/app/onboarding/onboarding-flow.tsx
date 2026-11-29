"use client";

import { useEffect, useRef, useState } from "react";

import { saveAnswer } from "@/actions/onboarding";
import { BuildingPlan, QuizScreen } from "@/components/quiz/quiz-screen";
import type { Plan } from "@/lib/plan";
import {
  QUESTIONS,
  TOTAL_QUESTIONS,
  allAnswered,
  type AnswerMap,
  type AnswerValue,
} from "@/lib/questions";

import { PlanReview } from "./plan-review";

type Stage = "quiz" | "building" | "review" | "error";

export function OnboardingFlow({
  initialAnswers,
  startIndex,
  existingHabitCount,
}: {
  initialAnswers: AnswerMap;
  startIndex: number;
  existingHabitCount: number;
}) {
  const [answers, setAnswers] = useState<AnswerMap>(initialAnswers);
  const [index, setIndex] = useState(startIndex);
  // Arriving with every answer already in hand — the usual case straight
  // after signing up from the quiz — goes straight to generating.
  const [stage, setStage] = useState<Stage>(() =>
    allAnswered(initialAnswers) ? "building" : "quiz",
  );
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The quiz advances immediately on tap; this keeps the last write so the
  // generator never runs before the final answer has landed.
  const pendingSave = useRef<Promise<unknown>>(Promise.resolve());
  const autoStarted = useRef(false);

  useEffect(() => {
    if (stage !== "building" || autoStarted.current) return;
    autoStarted.current = true;
    void generate();
    // generate is stable for this purpose; the guard above makes it run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const question = QUESTIONS[index];

  function record(value: AnswerValue) {
    setAnswers((previous) => ({ ...previous, [question.id]: value }));
    pendingSave.current = saveAnswer({
      questionId: question.id,
      value,
    }).catch(() => {
      setError("We couldn't save that answer. Check your connection.");
    });
  }

  function goForward() {
    if (index + 1 < TOTAL_QUESTIONS) {
      setIndex(index + 1);
    } else {
      void generate();
    }
  }

  async function generate() {
    setStage("building");
    setError(null);

    try {
      await pendingSave.current;

      const response = await fetch("/api/plan", { method: "POST" });
      const data = (await response.json()) as
        | { ok: true; plan: Plan }
        | { ok: false; error: string };

      if (!response.ok || !data.ok) {
        setError(
          data.ok === false
            ? data.error
            : "Something went wrong building your plan.",
        );
        setStage("error");
        return;
      }

      setPlan(data.plan);
      setStage("review");
    } catch {
      setError("Couldn't reach the server. Check your connection.");
      setStage("error");
    }
  }

  if (stage === "building") return <BuildingPlan />;

  if (stage === "error") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
        <h1 className="display text-xl">That didn&rsquo;t work</h1>
        <p className="text-sm leading-relaxed text-muted">
          {error ?? "Something went wrong building your plan."}
        </p>
        <div className="flex w-full flex-col gap-2">
          <button
            type="button"
            onClick={() => void generate()}
            className="tap w-full rounded-field bg-moss px-6 font-medium text-moss-ink"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => {
              setStage("quiz");
              setIndex(TOTAL_QUESTIONS - 1);
            }}
            className="tap w-full rounded-field border border-line px-6 text-muted"
          >
            Back to the questions
          </button>
        </div>
      </main>
    );
  }

  if (stage === "review" && plan) {
    return (
      <PlanReview
        plan={plan}
        existingHabitCount={existingHabitCount}
        onRegenerate={() => void generate()}
      />
    );
  }

  const answered = answers[question.id] !== undefined;

  return (
    <QuizScreen
      question={question}
      position={index + 1}
      total={TOTAL_QUESTIONS}
      progressPercent={((index + (answered ? 1 : 0)) / TOTAL_QUESTIONS) * 100}
      selected={answers[question.id]}
      onRecord={record}
      onAdvance={goForward}
      onBack={() => setIndex(Math.max(0, index - 1))}
      canGoBack={index > 0}
      error={error}
    />
  );
}
