"use client";

import { SignUp } from "@clerk/nextjs";
import { useEffect, useState } from "react";

import { BalancePointMark } from "@/components/logo";
import { QuizScreen } from "@/components/quiz/quiz-screen";
import { useQuizNavigation } from "@/components/quiz/use-quiz-navigation";
import { readStoredAnswers, writeStoredAnswer } from "@/lib/quiz-storage";
import { firstUnansweredId, type AnswerValue } from "@/lib/questions";

/**
 * The quiz as a signed-out visitor sees it. Answers go to localStorage; the
 * Anthropic API is never called here — a plan costs money and needs an
 * account to belong to, so generation waits until sign-up.
 */
export function QuizFlow() {
  const nav = useQuizNavigation({});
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

    nav.setAnswers(stored);
    nav.setCurrentId(firstUnansweredId(stored));
    // Running once on mount is the point; nav is recreated every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (done) {
    return (
      <SignUpGate
        onBack={() => {
          setDone(false);
          nav.jumpToLast();
        }}
      />
    );
  }

  function handleAnswer(value: AnswerValue) {
    const questionId = nav.question.id;
    const result = nav.answer(value);
    writeStoredAnswer(questionId, value);
    if (result.done) setDone(true);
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
