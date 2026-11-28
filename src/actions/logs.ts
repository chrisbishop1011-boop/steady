"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { dayLogs, habitLogs, habits } from "@/db/schema";
import { isISODate } from "@/lib/dates";
import { getToday, requireUserId } from "@/lib/session";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BEST_MOMENT_MAX = 500;

function revalidateScreens() {
  revalidatePath("/today");
  revalidatePath("/progress");
}

/** Rejects malformed dates and anything in the future. */
async function assertLoggableDate(date: string) {
  if (!isISODate(date)) throw new Error("Invalid date");
  const today = await getToday();
  if (date > today) throw new Error("Cannot log a future day");
}

async function assertOwnsHabit(userId: string, habitId: string) {
  if (!UUID_PATTERN.test(habitId)) throw new Error("Invalid habit");

  const rows = await db()
    .select({ id: habits.id })
    .from(habits)
    .where(and(eq(habits.id, habitId), eq(habits.userId, userId)))
    .limit(1);

  if (rows.length === 0) throw new Error("Habit not found");
}

export async function setHabitLog(input: {
  habitId: string;
  date: string;
  done: boolean;
}): Promise<void> {
  const userId = await requireUserId();
  await assertLoggableDate(input.date);
  await assertOwnsHabit(userId, input.habitId);

  if (input.done) {
    await db()
      .insert(habitLogs)
      .values({ userId, habitId: input.habitId, date: input.date })
      .onConflictDoNothing();
  } else {
    await db()
      .delete(habitLogs)
      .where(
        and(
          eq(habitLogs.userId, userId),
          eq(habitLogs.habitId, input.habitId),
          eq(habitLogs.date, input.date),
        ),
      );
  }

  revalidateScreens();
}

export async function setEnergy(input: {
  date: string;
  energy: number | null;
}): Promise<void> {
  const userId = await requireUserId();
  await assertLoggableDate(input.date);

  const energy =
    input.energy === null
      ? null
      : Math.min(5, Math.max(1, Math.round(input.energy)));

  await db()
    .insert(dayLogs)
    .values({ userId, date: input.date, energy })
    .onConflictDoUpdate({
      target: [dayLogs.userId, dayLogs.date],
      set: { energy, updatedAt: new Date() },
    });

  revalidateScreens();
}

export async function setBestMoment(input: {
  date: string;
  bestMoment: string;
}): Promise<void> {
  const userId = await requireUserId();
  await assertLoggableDate(input.date);

  const trimmed = input.bestMoment.trim().slice(0, BEST_MOMENT_MAX);
  const bestMoment = trimmed.length > 0 ? trimmed : null;

  await db()
    .insert(dayLogs)
    .values({ userId, date: input.date, bestMoment })
    .onConflictDoUpdate({
      target: [dayLogs.userId, dayLogs.date],
      set: { bestMoment, updatedAt: new Date() },
    });

  revalidateScreens();
}
