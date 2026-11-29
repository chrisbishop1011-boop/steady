import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { hasCompletedOnboarding } from "@/lib/onboarding";

import { QuizFlow } from "./quiz-flow";

export const metadata: Metadata = { title: "The quiz" };

/** Public: the whole point is that you can answer before you have an account. */
export const dynamic = "force-dynamic";

export default async function QuizPage() {
  const { userId } = await auth();

  // Someone already signed in belongs in the real onboarding, which saves
  // answers to the database rather than localStorage.
  if (userId) {
    if (await hasCompletedOnboarding(userId)) redirect("/today");
    redirect("/onboarding");
  }

  return <QuizFlow />;
}
