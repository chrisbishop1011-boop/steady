import "server-only";

import { and, asc, eq, gte, lte } from "drizzle-orm";

import { db } from "@/db";
import { dayLogs, habitLogs, habits, type DayLog, type Habit } from "@/db/schema";

import type { ISODate } from "./dates";

/**
 * Postgres sorts enum columns in declaration order, which is already
 * Rest, Move, Fuel, People, Play.
 */
export async function listHabits(
  userId: string,
  { includeArchived = false }: { includeArchived?: boolean } = {},
): Promise<Habit[]> {
  return db()
    .select()
    .from(habits)
    .where(
      includeArchived
        ? eq(habits.userId, userId)
        : and(eq(habits.userId, userId), eq(habits.active, true)),
    )
    .orderBy(asc(habits.category), asc(habits.sortOrder), asc(habits.createdAt));
}

export type LogEntry = { habitId: string; date: ISODate };

export async function listHabitLogsBetween(
  userId: string,
  from: ISODate,
  to: ISODate,
): Promise<LogEntry[]> {
  return db()
    .select({ habitId: habitLogs.habitId, date: habitLogs.date })
    .from(habitLogs)
    .where(
      and(
        eq(habitLogs.userId, userId),
        gte(habitLogs.date, from),
        lte(habitLogs.date, to),
      ),
    );
}

/** Distinct dates that have at least one habit logged — the streak input. */
export async function listLoggedDatesBetween(
  userId: string,
  from: ISODate,
  to: ISODate,
): Promise<Set<ISODate>> {
  const rows = await db()
    .selectDistinct({ date: habitLogs.date })
    .from(habitLogs)
    .where(
      and(
        eq(habitLogs.userId, userId),
        gte(habitLogs.date, from),
        lte(habitLogs.date, to),
      ),
    );

  return new Set(rows.map((row) => row.date));
}

export async function getDayLog(
  userId: string,
  date: ISODate,
): Promise<DayLog | null> {
  const rows = await db()
    .select()
    .from(dayLogs)
    .where(and(eq(dayLogs.userId, userId), eq(dayLogs.date, date)))
    .limit(1);

  return rows[0] ?? null;
}

export async function listDayLogsBetween(
  userId: string,
  from: ISODate,
  to: ISODate,
): Promise<Pick<DayLog, "date" | "energy">[]> {
  return db()
    .select({ date: dayLogs.date, energy: dayLogs.energy })
    .from(dayLogs)
    .where(
      and(
        eq(dayLogs.userId, userId),
        gte(dayLogs.date, from),
        lte(dayLogs.date, to),
      ),
    );
}

/** Counts per habit id from a flat list of log rows. */
export function countByHabit(entries: LogEntry[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entry of entries) {
    counts[entry.habitId] = (counts[entry.habitId] ?? 0) + 1;
  }
  return counts;
}
