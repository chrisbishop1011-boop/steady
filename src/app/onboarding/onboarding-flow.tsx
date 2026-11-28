"use client";

import { useRef, useState } from "react";

import { saveAnswer } from "@/actions/onboarding";
import { CheckIcon, ChevronLeftIcon } from "@/components/icons";
import { BalancePointMark } from "@/components/logo";
import type { Plan } from "@/lib/plan";
import {
  QUESTIONS,
  TOTAL_QUESTIONS,
  type AnswerMap,
  type AnswerValue,
  type Question,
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
  const [stage, setStage] = useState<Stage>("quiz");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The quiz advances immediately on tap; this keeps the last write so the
  // generator never runs before the final answer has landed.
  const pendingSave = useRef<Promise<unknown>>(Promise.resolve());

  const question = QUESTIONS[index];
  const selected = answers[question.id];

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

  const progress = ((index + (selected === undefined ? 0 : 1)) /
    TOTAL_QUESTIONS) *
    100;

  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-header-line bg-header px-4 pb-4 text-header-ink pad-top-safe">
        <div className="mx-auto max-w-md">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setIndex(Math.max(0, index - 1))}
              disabled={index === 0}
              aria-label="Previous question"
              className="tap -ml-2 flex items-center justify-center rounded-field text-header-ink-soft disabled:opacity-25"
            >
              <ChevronLeftIcon className="h-6 w-6" />
            </button>

            <div className="text-center">
              <p className="text-xs text-header-ink-soft">
                Question {index + 1} of {TOTAL_QUESTIONS}
              </p>
              <p className="display text-base">{question.section}</p>
            </div>

            {/* Balances the back button and keeps the label centred. */}
            <span className="tap flex items-center justify-center">
              <BalancePointMark className="h-7 w-7" tone="on-moss" />
            </span>
          </div>

          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/25"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={TOTAL_QUESTIONS}
            aria-valuenow={index + 1}
            aria-label="Quiz progress"
          >
            <div
              className="h-full rounded-full bg-ginkgo transition-[width] duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </header>

      <QuestionBody
        key={question.id}
        question={question}
        selected={selected}
        onRecord={record}
        onAdvance={goForward}
      />

      {error ? (
        <p
          role="status"
          className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-md rounded-card border border-line bg-surface px-4 py-3 text-center text-sm"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

function QuestionBody({
  question,
  selected,
  onRecord,
  onAdvance,
}: {
  question: Question;
  selected: AnswerValue | undefined;
  onRecord: (value: AnswerValue) => void;
  onAdvance: () => void;
}) {
  // Multi-select keeps a local draft until Continue is pressed.
  const [picked, setPicked] = useState<string[]>(
    Array.isArray(selected) ? selected : [],
  );

  return (
    <main className="mx-auto max-w-md px-4 pb-36 pt-9">
      <h1 className="display text-2xl leading-snug">{question.prompt}</h1>

      {question.kind === "single" ? (
        <ul className="mt-7 space-y-2.5">
          {question.options.map((option) => (
            <li key={option}>
              <OptionButton
                label={option}
                active={selected === option}
                onClick={() => {
                  onRecord(option);
                  onAdvance();
                }}
              />
            </li>
          ))}
        </ul>
      ) : null}

      {question.kind === "scale" ? (
        <>
          <div className="mt-7 grid grid-cols-5 gap-2">
            {Array.from(
              { length: question.max - question.min + 1 },
              (_, offset) => question.min + offset,
            ).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  onRecord(value);
                  onAdvance();
                }}
                aria-pressed={selected === value}
                className={`tap rounded-field border text-lg tabular-nums transition-colors ${
                  selected === value
                    ? "border-moss bg-moss font-medium text-moss-ink"
                    : "border-line bg-surface active:bg-moss-tint"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
          <div className="mt-3 flex justify-between text-xs text-muted">
            <span>
              {question.min} · {question.minLabel}
            </span>
            <span>
              {question.max} · {question.maxLabel}
            </span>
          </div>
        </>
      ) : null}

      {question.kind === "multi" ? (
        <>
          <p className="mt-2 text-sm text-muted">Choose as many as you like.</p>
          <ul className="mt-5 space-y-2.5">
            {question.options.map((option) => {
              const active = picked.includes(option);

              return (
                <li key={option}>
                  <OptionButton
                    label={option}
                    active={active}
                    onClick={() =>
                      setPicked((current) =>
                        active
                          ? current.filter((item) => item !== option)
                          : [...current, option],
                      )
                    }
                  />
                </li>
              );
            })}
          </ul>

          <div className="fixed inset-x-0 bottom-0 border-t border-line bg-bg/95 px-4 pt-3 pad-bottom-safe backdrop-blur">
            <div className="mx-auto max-w-md">
              <button
                type="button"
                disabled={picked.length === 0}
                onClick={() => {
                  onRecord(picked);
                  onAdvance();
                }}
                className="tap w-full rounded-field bg-moss px-6 font-medium text-moss-ink disabled:opacity-40"
              >
                Continue
              </button>
            </div>
          </div>
        </>
      ) : null}
    </main>
  );
}

function OptionButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`tap flex w-full items-center gap-3 rounded-card border px-4 py-3 text-left text-base transition-colors ${
        active
          ? "border-moss bg-moss-tint"
          : "border-line bg-surface active:bg-moss-tint"
      }`}
    >
      <span
        aria-hidden
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
          active ? "border-moss bg-moss text-moss-ink" : "border-line"
        }`}
      >
        {active ? <CheckIcon className="h-4 w-4" /> : null}
      </span>
      <span className="flex-1">{label}</span>
    </button>
  );
}

function BuildingPlan() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-8 text-center">
      <span
        aria-hidden
        className="h-16 w-16 animate-pulse rounded-full border border-line bg-moss-tint [animation-duration:2.8s]"
      />
      <div>
        <h1 className="display text-xl" aria-live="polite">
          Building your plan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Reading your answers and picking a handful of small things that fit
          your week. This takes a few seconds.
        </p>
      </div>
    </main>
  );
}
