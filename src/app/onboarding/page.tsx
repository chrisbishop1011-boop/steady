import { and, count, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { habits } from "@/db/schema";
import { getOnboarding } from "@/lib/onboarding";
import { firstUnansweredIndex } from "@/lib/questions";
import { requireUserId } from "@/lib/session";

import { OnboardingFlow } from "./onboarding-flow";

export const metadata: Metadata = { title: "Your plan" };

export default async function OnboardingPage() {
  const userId = await requireUserId();

  const row = await getOnboarding(userId);
  if (row?.completedAt) redirect("/today");

  const answers = row?.answers ?? {};

  const [{ existing } = { existing: 0 }] = await db()
    .select({ existing: count() })
    .from(habits)
    .where(and(eq(habits.userId, userId), eq(habits.active, true)));

  return (
    <OnboardingFlow
      initialAnswers={answers}
      startIndex={firstUnansweredIndex(answers)}
      existingHabitCount={Number(existing) || 0}
    />
  );
}
