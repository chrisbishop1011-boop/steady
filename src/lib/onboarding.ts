import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { onboarding, type Onboarding } from "@/db/schema";

export async function getOnboarding(
  userId: string,
): Promise<Onboarding | null> {
  const rows = await db()
    .select()
    .from(onboarding)
    .where(eq(onboarding.userId, userId))
    .limit(1);

  return rows[0] ?? null;
}

export async function hasCompletedOnboarding(userId: string): Promise<boolean> {
  const rows = await db()
    .select({ completedAt: onboarding.completedAt })
    .from(onboarding)
    .where(eq(onboarding.userId, userId))
    .limit(1);

  return rows[0]?.completedAt != null;
}
