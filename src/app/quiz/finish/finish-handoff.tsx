"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { importQuizAnswers } from "@/actions/onboarding";
import { clearStoredAnswers, readStoredAnswers } from "@/lib/quiz-storage";

export function FinishHandoff() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // Strict mode runs effects twice in development; the import is
    // idempotent but there is no reason to send it twice.
    if (started.current) return;
    started.current = true;

    const answers = readStoredAnswers();

    importQuizAnswers(answers)
      .then(() => {
        clearStoredAnswers();
        router.replace("/onboarding");
      })
      .catch(() => setFailed(true));
  }, [router]);

  if (failed) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
        <h1 className="display text-xl">Almost there</h1>
        <p className="text-sm leading-relaxed text-muted">
          Your account is set up, but we couldn&rsquo;t move your answers
          across. You can pick up the questions from here.
        </p>
        <button
          type="button"
          onClick={() => router.replace("/onboarding")}
          className="tap w-full rounded-field bg-moss px-6 font-medium text-moss-ink"
        >
          Continue
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-8 text-center">
      <span
        aria-hidden
        className="h-16 w-16 animate-pulse rounded-full border border-line bg-moss-tint [animation-duration:2.8s]"
      />
      <h1 className="display text-xl" aria-live="polite">
        Setting up your account
      </h1>
    </main>
  );
}
