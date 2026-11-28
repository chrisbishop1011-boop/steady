import { redirect } from "next/navigation";

import { BottomNav } from "@/components/bottom-nav";
import { TimeZoneSync } from "@/components/time-zone-sync";
import { hasCompletedOnboarding } from "@/lib/onboarding";
import { getToday, requireUserId } from "@/lib/session";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Redirect signed-out visitors before any of the three screens render.
  const userId = await requireUserId();

  // Nobody types habits from scratch on their first visit — they take the quiz.
  if (!(await hasCompletedOnboarding(userId))) {
    redirect("/onboarding");
  }

  const today = await getToday();

  return (
    <div className="min-h-dvh bg-bg">
      <TimeZoneSync serverToday={today} />
      {/* Clears the fixed bottom nav. */}
      <div className="pb-24">{children}</div>
      <BottomNav />
    </div>
  );
}
