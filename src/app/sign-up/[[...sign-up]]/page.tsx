import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";

import { BalancePointMark } from "@/components/logo";

export const metadata: Metadata = { title: "Sign up" };

export default function SignUpPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-bg px-4 py-12">
      <div className="text-center">
        <BalancePointMark className="mx-auto h-20 w-20" />
        <h1 className="display mt-3 text-3xl">Steady</h1>
        <p className="mt-2 text-sm text-muted">
          Answer twenty questions and we&rsquo;ll build your first week.
        </p>
      </div>
      <SignUp />
    </main>
  );
}
