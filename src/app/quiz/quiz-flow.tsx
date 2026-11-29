"use client";

import { SignUp } from "@clerk/nextjs";
import { useEffect, useState } from "react";

import { BalancePointMark } from "@/components/logo";
import { QuizScreen } from "@/components/quiz/quiz-screen";
import {
  readStoredAnswers,
  writeStoredAnswer,
} from "@/lib/quiz-storage";
import {
  QUESTIONS,
  TOTAL_QUESTIONS,
  firstUnansweredIndex,
  type AnswerMap,
  type AnswerValue,
} from "@/lib/questions";

/**
 * The quiz as a signed-out visitor sees it. Answers go to localStorage; the
 * Anthropic API is never called here — a plan costs money and needs an
 * account to belong to, so generation waits until sign-up.
 */
export function QuizFlow() {
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);

  /**
   * localStorage can't be read during the server render. Rather than hold
   * back the first paint — which shows a blank screen to everyone to spare
   * returning visitors one frame — question one renders immediately and the
   * resume position is corrected on mount.
   */
  useEffect(() => {
    const stored = readStoredAnswers();
    if (Object.keys(stored).length === 0) return;

    setAnswers(stored);
    setIndex(firstUnansweredIndex(stored));
  }, []);

  if (done) {
    return (
      <SignUpGate
        onBack={() => {
          setDone(false);
          setIndex(TOTAL_QUESTIONS - 1);
        }}
      />
    );
  }

  const question = QUESTIONS[index];

  function record(value: AnswerValue) {
    setAnswers((previous) => ({ ...previous, [question.id]: value }));
    writeStoredAnswer(question.id, value);
  }

  function goForward() {
    if (index + 1 < TOTAL_QUESTIONS) {
      setIndex(index + 1);
    } else {
      setDone(true);
    }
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
    />
  );
}

function SignUpGate({ onBack }: { onBack: () => void }) {
  return (
    <main className="min-h-dvh bg-bg px-4 py-10">
      <div className="mx-auto max-w-md">
        <div className="text-center">
          <BalancePointMark className="mx-auto h-16 w-16" />
          <h1 className="display mt-5 text-2xl leading-tight">
            Your plan is ready
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            Create a free account to see it. Your answers are already saved on
            this device and move across as soon as you sign up.
          </p>
        </div>

        <div className="mt-8 flex justify-center">
          <SignUp
            routing="hash"
            signInUrl="/sign-in"
            forceRedirectUrl="/quiz/finish"
          />
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          <button type="button" onClick={onBack} className="tap underline">
            Go back to the questions
          </button>
        </p>
      </div>
    </main>
  );
}
