import { UserButton } from "@clerk/nextjs";
import type { Metadata } from "next";

import { AppHeader } from "@/components/app-header";
import { EmptyState } from "@/components/empty-state";
import {
  addDays,
  formatShortDate,
  startOfWeek,
  weekDates,
  weekdayIndex,
} from "@/lib/dates";
import {
  countByHabit,
  listDayLogsBetween,
  listHabitLogsBetween,
  listHabits,
} from "@/lib/queries";
import { average, weeklyScore } from "@/lib/score";
import { getToday, requireUserId } from "@/lib/session";

import { WeekGrid } from "./week-grid";
import { WeeklyBars, type WeekSummary } from "./weekly-bars";

export const metadata: Metadata = { title: "Progress" };

const WEEKS = 12;

export default async function ProgressPage() {
  const userId = await requireUserId();
  const today = await getToday();

  const currentWeekStart = startOfWeek(today);
  const firstWeekStart = addDays(currentWeekStart, -7 * (WEEKS - 1));
  const rangeEnd = addDays(currentWeekStart, 6);

  const habits = await listHabits(userId, { includeArchived: true });

  if (habits.length === 0) {
    return (
      <>
        <AppHeader title="Progress" action={<UserButton />} />
        <EmptyState
          title="No progress to show yet"
          body="Once you have a habit or two, this screen fills in with your week and the twelve before it."
          cta={{ href: "/habits", label: "Add your first habit" }}
        />
      </>
    );
  }

  const [logs, days] = await Promise.all([
    listHabitLogsBetween(userId, firstWeekStart, rangeEnd),
    listDayLogsBetween(userId, firstWeekStart, rangeEnd),
  ]);

  const doneKeys = new Set(logs.map((log) => `${log.habitId}|${log.date}`));

  // ---- This week's grid: active habits x Mon-Sun ----
  const dates = weekDates(today);
  const thisWeekCounts = countByHabit(
    logs.filter((log) => log.date >= currentWeekStart && log.date <= rangeEnd),
  );

  const gridRows = habits
    .filter((habit) => habit.active)
    .map((habit) => ({
      id: habit.id,
      name: habit.name,
      weeklyTarget: habit.weeklyTarget,
      count: thisWeekCounts[habit.id] ?? 0,
      cells: dates.map((date) => doneKeys.has(`${habit.id}|${date}`)),
    }));

  // ---- 12-week score history ----
  const weeks: WeekSummary[] = Array.from({ length: WEEKS }, (_, index) => {
    const start = addDays(firstWeekStart, index * 7);
    const end = addDays(start, 6);

    const counts = countByHabit(
      logs.filter((log) => log.date >= start && log.date <= end),
    );

    /**
     * A habit counts towards a past week if it existed by the end of it and is
     * either still active or was actually ticked that week. That keeps
     * archived habits in their own history without dragging later weeks down.
     */
    const eligible = habits.filter((habit) => {
      const createdOn = habit.createdAt.toISOString().slice(0, 10);
      const existed = createdOn <= end;
      return existed && (habit.active || (counts[habit.id] ?? 0) > 0);
    });

    const score = weeklyScore(
      eligible.map((habit) => ({
        weeklyTarget: habit.weeklyTarget,
        count: counts[habit.id] ?? 0,
      })),
    );

    const energies = days
      .filter(
        (day) => day.date >= start && day.date <= end && day.energy !== null,
      )
      .map((day) => day.energy as number);

    return {
      start,
      end,
      percent: score.percent,
      earned: score.earned,
      target: score.target,
      avgEnergy: average(energies),
    };
  });

  return (
    <>
      <AppHeader
        title="Progress"
        subtitle={`Week of ${formatShortDate(currentWeekStart)}`}
        action={<UserButton />}
      />

      <main className="mx-auto max-w-md px-4 pt-6">
        <section>
          <h2 className="display px-1 text-sm text-muted">This week</h2>
          {gridRows.length > 0 ? (
            <WeekGrid
              rows={gridRows}
              dates={dates}
              todayIndex={weekdayIndex(today)}
            />
          ) : (
            <p className="mt-2 text-sm text-muted">
              All of your habits are archived, so there is nothing to tick this
              week.
            </p>
          )}
        </section>

        <section className="mt-9">
          <h2 className="display px-1 text-sm text-muted">Last 12 weeks</h2>
          <WeeklyBars weeks={weeks} />
        </section>
      </main>
    </>
  );
}
