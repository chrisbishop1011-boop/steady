"use client";

import { useEffect, useRef, useState } from "react";

import { saveAnswer } from "@/actions/onboarding";
import { BuildingPlan, QuizScreen } from "@/components/quiz/quiz-screen";
import { useQuizNavigation } from "@/components/quiz/use-quiz-navigation";
import type { Plan } from "@/lib/plan";
import { allAnswered, type AnswerMap, type AnswerValue } from "@/lib/questions";

import { PlanReview } from "./plan-review";

type Stage = "quiz" | "building" | "review" | "error";

export function OnboardingFlow({
  initialAnswers,
  existingHabitCount,
}: {
  initialAnswers: AnswerMap;
  existingHabitCount: number;
}) {
  const nav = useQuizNavigation(initialAnswers);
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
    // Guarded to run at most once; generate reads only refs and setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleAnswer(value: AnswerValue) {
    const questionId = nav.question.id;
    const result = nav.answer(value);

    pendingSave.current = saveAnswer({ questionId, value }).catch(() => {
      setError("We couldn't save that answer. Check your connection.");
    });

    if (result.done) void generate();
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
              nav.jumpToLast();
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

  return (
    <QuizScreen
      question={nav.question}
      position={nav.position}
      total={nav.total}
      progressPercent={nav.progressPercent}
      selected={nav.selected}
      options={nav.options}
      onAnswer={handleAnswer}
      onBack={nav.goBack}
      canGoBack={nav.canGoBack}
      error={error}
    />
  );
}
