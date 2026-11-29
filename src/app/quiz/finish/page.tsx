import type { Metadata } from "next";

import { requireUserId } from "@/lib/session";

import { FinishHandoff } from "./finish-handoff";

export const metadata: Metadata = { title: "Setting up" };

export const dynamic = "force-dynamic";

/**
 * Where Clerk lands people after they sign up from the quiz. The answers are
 * still only on the device at this point, so a client component hands them
 * over before onboarding takes it from here.
 */
export default async function QuizFinishPage() {
  await requireUserId();

  return <FinishHandoff />;
}
