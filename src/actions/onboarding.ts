"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { habits, onboarding } from "@/db/schema";
import { clampSummary, PlanSchema, type Plan } from "@/lib/plan";
import {
  findQuestion,
  isValidAnswer,
  type AnswerMap,
  type AnswerValue,
} from "@/lib/questions";
import { requireUserId } from "@/lib/session";

/** Saves one answer as it's given, so the quiz can be resumed. */
export async function saveAnswer(input: {
  questionId: string;
  value: AnswerValue;
}): Promise<void> {
  const userId = await requireUserId();

  const question = findQuestion(input.questionId);
  if (!question) throw new Error("Unknown question");
  if (!isValidAnswer(question, input.value)) throw new Error("Invalid answer");

  const patch = JSON.stringify({ [question.id]: input.value });

  await db()
    .insert(onboarding)
    .values({ userId, answers: { [question.id]: input.value } })
    .onConflictDoUpdate({
      target: onboarding.userId,
      // jsonb || jsonb merges the patch into whatever is already stored.
      set: { answers: sql`${onboarding.answers} || ${patch}::jsonb` },
    });
}

/**
 * Moves answers given before sign-up into the database. Existing answers win,
 * so re-running this can never overwrite something answered while signed in.
 */
export async function importQuizAnswers(answers: AnswerMap): Promise<void> {
  const userId = await requireUserId();

  const clean: AnswerMap = {};
  for (const [id, value] of Object.entries(answers)) {
    const question = findQuestion(id);
    if (question && isValidAnswer(question, value)) clean[id] = value;
  }

  if (Object.keys(clean).length === 0) return;

  const patch = JSON.stringify(clean);

  await db()
    .insert(onboarding)
    .values({ userId, answers: clean })
    .onConflictDoUpdate({
      target: onboarding.userId,
      // Imported answers go underneath whatever is already stored.
      set: { answers: sql`${patch}::jsonb || ${onboarding.answers}` },
    });

  revalidatePath("/onboarding");
}

/** Creates the habits from an accepted plan and finishes onboarding. */
export async function acceptPlan(input: Plan): Promise<void> {
  const userId = await requireUserId();

  const parsed = PlanSchema.safeParse(input);
  if (!parsed.success) throw new Error("That plan is no longer valid.");

  const plan = parsed.data;

  const [{ next } = { next: 0 }] = await db()
    .select({ next: sql<number>`coalesce(max(${habits.sortOrder}), -1) + 1` })
    .from(habits)
    .where(eq(habits.userId, userId));

  const base = Number(next) || 0;

  await db()
    .insert(habits)
    .values(
      plan.habits.map((habit, index) => ({
        userId,
        category: habit.category,
        name: habit.name,
        why: habit.why,
        weeklyTarget: habit.weekly_target,
        sortOrder: base + index,
      })),
    );

  await db()
    .insert(onboarding)
    .values({
      userId,
      summary: clampSummary(plan.summary),
      completedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: onboarding.userId,
      set: { summary: clampSummary(plan.summary), completedAt: new Date() },
    });

  revalidatePath("/today");
  revalidatePath("/habits");
  revalidatePath("/progress");
  redirect("/today");
}

/** Clears the answers and sends the user back through the quiz. */
export async function retakeQuiz(): Promise<void> {
  const userId = await requireUserId();

  await db()
    .insert(onboarding)
    .values({ userId, answers: {}, summary: null, completedAt: null })
    .onConflictDoUpdate({
      target: onboarding.userId,
      set: { answers: {}, summary: null, completedAt: null },
    });

  revalidatePath("/habits");
  redirect("/onboarding");
}
