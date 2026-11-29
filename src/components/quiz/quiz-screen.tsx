"use client";

import { useState } from "react";

import { CheckIcon, ChevronLeftIcon } from "@/components/icons";
import { BalancePointMark } from "@/components/logo";
import type { AnswerValue, Question } from "@/lib/questions";

/**
 * One question, with the header that frames it. Both the signed-out quiz and
 * the signed-in onboarding render this; they differ only in where the answer
 * is persisted, which the parent owns.
 */
export function QuizScreen({
  question,
  position,
  total,
  progressPercent,
  selected,
  options,
  onAnswer,
  onBack,
  canGoBack,
  error,
}: {
  question: Question;
  /** 1-based position among the questions that apply to this person. */
  position: number;
  total: number;
  progressPercent: number;
  selected: AnswerValue | undefined;
  /** Overrides the question's own options when some don't apply. */
  options?: readonly string[];
  /** Records the answer and moves on — every question type does both. */
  onAnswer: (value: AnswerValue) => void;
  onBack: () => void;
  canGoBack: boolean;
  error?: string | null;
}) {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-header-line bg-header px-4 pb-4 text-header-ink pad-top-safe">
        <div className="mx-auto max-w-md">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              disabled={!canGoBack}
              aria-label="Previous question"
              className="tap -ml-2 flex items-center justify-center rounded-field text-header-ink-soft disabled:opacity-25"
            >
              <ChevronLeftIcon className="h-6 w-6" />
            </button>

            <div className="text-center">
              <p className="text-xs text-header-ink-soft">
                Question {position} of {total}
              </p>
              <p className="display text-base">{question.section}</p>
            </div>

            <span className="tap flex items-center justify-center">
              <BalancePointMark className="h-7 w-7" tone="on-moss" />
            </span>
          </div>

          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/25"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={position}
            aria-label="Quiz progress"
          >
            <div
              className="h-full rounded-full bg-ginkgo transition-[width] duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </header>

      <QuestionBody
        key={question.id}
        question={question}
        options={options ?? ("options" in question ? question.options : [])}
        selected={selected}
        onAnswer={onAnswer}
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
  options,
  selected,
  onAnswer,
}: {
  question: Question;
  options: readonly string[];
  selected: AnswerValue | undefined;
  onAnswer: (value: AnswerValue) => void;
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
          {options.map((option) => (
            <li key={option}>
              <OptionButton
                label={option}
                active={selected === option}
                onClick={() => onAnswer(option)}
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
                onClick={() => onAnswer(value)}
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
            {options.map((option) => {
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
                onClick={() => onAnswer(picked)}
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

export function BuildingPlan() {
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
