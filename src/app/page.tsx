import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { hasCompletedOnboarding } from "@/lib/onboarding";

/**
 * Where "/" sends you depends on who is asking, so it can never be
 * prerendered — a static redirect here is what made the root 404 in
 * production while /today worked.
 */
export const dynamic = "force-dynamic";

export default async function RootPage() {
  const { userId } = await auth();

  if (!userId) redirect("/sign-in");
  if (!(await hasCompletedOnboarding(userId))) redirect("/onboarding");

  redirect("/today");
}
