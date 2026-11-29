import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BalancePointMark } from "@/components/logo";
import { hasCompletedOnboarding } from "@/lib/onboarding";

/**
 * Signed-out visitors get the welcome screen; everyone else is routed on.
 * Depends on who is asking, so it can never be prerendered.
 */
export const dynamic = "force-dynamic";

export default async function RootPage() {
  const { userId } = await auth();

  if (userId) {
    if (!(await hasCompletedOnboarding(userId))) redirect("/onboarding");
    redirect("/today");
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-bg px-6 py-16 text-center">
      <div className="w-full max-w-sm">
        <BalancePointMark className="mx-auto h-24 w-24" />

        <h1 className="display mt-7 text-3xl leading-tight">
          A calmer week, one small habit at a time
        </h1>

        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          Answer a few questions about how life is going and we&rsquo;ll build
          you a starter plan across rest, movement, fuel, people and play.
        </p>

        <Link
          href="/quiz"
          className="tap mt-9 flex w-full items-center justify-center rounded-field bg-moss px-6 font-medium text-moss-ink"
        >
          Start the 3-minute quiz
        </Link>

        <p className="mt-5 text-sm text-muted">
          Already have an account?{" "}
          <Link href="/sign-in" className="font-medium text-moss underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
