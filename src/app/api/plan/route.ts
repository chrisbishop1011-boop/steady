import { NextResponse } from "next/server";

import { getOnboarding } from "@/lib/onboarding";
import type { Plan } from "@/lib/plan";
import { requestPlan } from "@/lib/plan-generation";
import { applicableQuestions, isAnswered } from "@/lib/questions";
import { requireUserId } from "@/lib/session";

export const runtime = "nodejs";
export const maxDuration = 60;

type PlanResponse = { ok: true; plan: Plan } | { ok: false; error: string };

export async function POST() {
  const userId = await requireUserId();

  // Read the answers from the database rather than the request body — the
  // client doesn't get to choose what the coach is told.
  const row = await getOnboarding(userId);
  const answers = row?.answers ?? {};

  // Only the questions this person was actually asked need answering.
  const unanswered = applicableQuestions(answers).filter(
    (question) => !isAnswered(question, answers),
  );

  if (unanswered.length > 0) {
    return NextResponse.json<PlanResponse>(
      { ok: false, error: "Some questions are still unanswered." },
      { status: 400 },
    );
  }

  const result = await requestPlan(answers);

  if (!result.ok) {
    return NextResponse.json<PlanResponse>(
      { ok: false, error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json<PlanResponse>({ ok: true, plan: result.plan });
}
