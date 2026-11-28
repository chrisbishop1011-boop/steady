import { UserButton } from "@clerk/nextjs";
import type { Metadata } from "next";

import { AppHeader } from "@/components/app-header";
import { EmptyState } from "@/components/empty-state";
import type { Category } from "@/lib/categories";
import { addDays, formatDayAndMonth, isISODate, startOfWeek } from "@/lib/dates";
import {
  countByHabit,
  getDayLog,
  listHabitLogsBetween,
  listHabits,
  listLoggedDatesBetween,
} from "@/lib/queries";
import { streakEndingBefore } from "@/lib/score";
import { getToday, requireUserId } from "@/lib/session";

import { TodayScreen } from "./today-screen";

export const metadata: Metadata = { title: "Today" };

/** How far back to look for an unbroken run of logged days. */
const STREAK_WINDOW_DAYS = 400;

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ d?: string | string[] }>;
}) {
  const userId = await requireUserId();
  const today = await getToday();

  const { d } = await searchParams;
  const requested = Array.isArray(d) ? d[0] : d;
  // No future days, ever.
  const date = isISODate(requested) && requested <= today ? requested : today;

  const habits = await listHabits(userId);

  if (habits.length === 0) {
    return (
      <>
        <AppHeader
          title={formatDayAndMonth(date)}
          subtitle="Today"
          action={<UserButton />}
        />
        <EmptyState
          title="Nothing to tick yet"
          body="Add a few small habits across Rest, Move, Fuel, People and Play, and this screen becomes your daily check-in."
          cta={{ href: "/habits", label: "Add your first habit" }}
        />
      </>
    );
  }

  const weekStart = startOfWeek(date);
  const weekEnd = addDays(weekStart, 6);

  const [weekLogs, dayLog, loggedDates] = await Promise.all([
    listHabitLogsBetween(userId, weekStart, weekEnd),
    getDayLog(userId, date),
    listLoggedDatesBetween(
      userId,
      addDays(date, -STREAK_WINDOW_DAYS),
      addDays(date, -1),
    ),
  ]);

  return (
    <TodayScreen
      date={date}
      today={today}
      habits={habits.map((habit) => ({
        id: habit.id,
        category: habit.category as Category,
        name: habit.name,
        why: habit.why,
        weeklyTarget: habit.weeklyTarget,
      }))}
      initialDone={weekLogs
        .filter((log) => log.date === date)
        .map((log) => log.habitId)}
      initialWeekCounts={countByHabit(weekLogs)}
      streakBase={streakEndingBefore(loggedDates, date)}
      energy={dayLog?.energy ?? null}
      bestMoment={dayLog?.bestMoment ?? ""}
    />
  );
}
