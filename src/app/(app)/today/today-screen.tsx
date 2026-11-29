"use client";

import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";

import { setHabitLog } from "@/actions/logs";
import { Garden, GardenLegend } from "@/components/garden";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@/components/icons";
import { Logo } from "@/components/logo";
import { CATEGORIES, type Category } from "@/lib/categories";
import {
  addDays,
  formatDayAndMonth,
  relativeDayLabel,
  type ISODate,
} from "@/lib/dates";
import { categoryProgress, weeklyScore } from "@/lib/score";

import { DayNotes } from "./day-notes";

export type TodayHabit = {
  id: string;
  category: Category;
  name: string;
  why: string;
  weeklyTarget: number;
};

type Props = {
  date: ISODate;
  today: ISODate;
  habits: TodayHabit[];
  initialDone: string[];
  initialWeekCounts: Record<string, number>;
  streakBase: number;
  energy: number | null;
  bestMoment: string;
};

type Toggle = { habitId: string; done: boolean };

function dayHref(date: ISODate, today: ISODate) {
  return date === today ? "/today" : `/today?d=${date}`;
}

export function TodayScreen({
  date,
  today,
  habits,
  initialDone,
  initialWeekCounts,
  streakBase,
  energy,
  bestMoment,
}: Props) {
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Set briefly when a tick completes a category, so the garden grows once.
  const [grown, setGrown] = useState<Category | null>(null);

  const [optimistic, applyToggle] = useOptimistic(
    { done: initialDone, counts: initialWeekCounts },
    (current, toggle: Toggle) => ({
      done: toggle.done
        ? [...current.done, toggle.habitId]
        : current.done.filter((id) => id !== toggle.habitId),
      counts: {
        ...current.counts,
        [toggle.habitId]: Math.max(
          0,
          (current.counts[toggle.habitId] ?? 0) + (toggle.done ? 1 : -1),
        ),
      },
    }),
  );

  const doneToday = new Set(optimistic.done);

  const score = weeklyScore(
    habits.map((habit) => ({
      weeklyTarget: habit.weeklyTarget,
      count: optimistic.counts[habit.id] ?? 0,
    })),
  );

  const scoreRows = habits.map((habit) => ({
    category: habit.category,
    weeklyTarget: habit.weeklyTarget,
    count: optimistic.counts[habit.id] ?? 0,
  }));
  const progress = categoryProgress(scoreRows);

  // streakBase ends yesterday, so an untouched morning still shows the run.
  const streak = streakBase + (optimistic.done.length > 0 ? 1 : 0);

  function toggle(habit: TodayHabit) {
    const done = !doneToday.has(habit.id);

    if (done) {
      const after = habits.map((item) => ({
        category: item.category,
        weeklyTarget: item.weeklyTarget,
        count:
          (optimistic.counts[item.id] ?? 0) + (item.id === habit.id ? 1 : 0),
      }));
      const reached =
        progress[habit.category] < 1 &&
        categoryProgress(after)[habit.category] >= 1;

      if (reached) {
        setGrown(habit.category);
        window.setTimeout(() => setGrown(null), 700);
      }
    }

    startTransition(async () => {
      setError(null);
      applyToggle({ habitId: habit.id, done });
      try {
        await setHabitLog({ habitId: habit.id, date, done });
      } catch {
        setError("That didn't save. Check your connection and tap again.");
      }
    });
  }

  const previous = addDays(date, -1);
  const next = addDays(date, 1);
  const canGoForward = next <= today;
  const relative = relativeDayLabel(date, today);

  return (
    <>
      <header className="border-b border-header-line bg-header px-4 pb-4 text-header-ink pad-top-safe">
        <div className="mx-auto max-w-md">
          <div className="flex min-h-9 items-center justify-between">
            <Logo tone="on-moss" />
            <UserButton />
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <Link
              href={dayHref(previous, today)}
              aria-label={`Previous day, ${formatDayAndMonth(previous)}`}
              className="tap -ml-2 flex items-center justify-center rounded-field text-header-ink-soft active:bg-white/10"
            >
              <ChevronLeftIcon className="h-6 w-6" />
            </Link>

            <div className="text-center">
              <h1 className="display text-xl">{formatDayAndMonth(date)}</h1>
              <p className="text-xs text-header-ink-soft">{relative ?? " "}</p>
            </div>

            {canGoForward ? (
              <Link
                href={dayHref(next, today)}
                aria-label={`Next day, ${formatDayAndMonth(next)}`}
                className="tap -mr-2 flex items-center justify-center rounded-field text-header-ink-soft active:bg-white/10"
              >
                <ChevronRightIcon className="h-6 w-6" />
              </Link>
            ) : (
              <span
                aria-hidden
                className="tap flex items-center justify-center text-header-ink-soft/30"
              >
                <ChevronRightIcon className="h-6 w-6" />
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4">
        <section className="mt-4">
          <div className="overflow-hidden rounded-card border border-line">
            <Garden
              progress={progress}
              grown={grown}
              className="block h-[33vh] max-h-[260px] min-h-[150px] w-full"
            />
          </div>
          <GardenLegend progress={progress} className="mt-2.5" />
        </section>

        <section className="mt-5 rounded-card border border-line bg-surface p-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="display text-4xl leading-none tabular-nums">
                {score.percent}%
              </p>
              <p className="mt-1.5 text-xs text-muted">
                this week · {score.earned} of {score.target}
              </p>
            </div>
            <div className="text-right">
              <p className="display text-4xl leading-none tabular-nums">
                {streak}
              </p>
              <p className="mt-1.5 text-xs text-muted">
                day{streak === 1 ? "" : "s"} in a row
              </p>
            </div>
          </div>

          <div
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-line"
            role="img"
            aria-label={`Weekly score ${score.percent} percent`}
          >
            <div
              className="h-full rounded-full bg-moss transition-[width] duration-300 ease-out"
              style={{ width: `${score.percent}%` }}
            />
          </div>
        </section>

        {CATEGORIES.map((category) => {
          const rows = habits.filter((habit) => habit.category === category);
          if (rows.length === 0) return null;

          return (
            <section key={category} className="mt-7">
              <h2 className="display px-1 text-sm text-muted">{category}</h2>
              <ul className="mt-2.5 space-y-2.5">
                {rows.map((habit) => (
                  <li key={habit.id}>
                    <HabitRow
                      habit={habit}
                      done={doneToday.has(habit.id)}
                      count={optimistic.counts[habit.id] ?? 0}
                      onToggle={() => toggle(habit)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <DayNotes
          key={date}
          date={date}
          energy={energy}
          bestMoment={bestMoment}
        />
      </main>

      {error ? (
        <p
          role="status"
          className="fixed inset-x-4 bottom-28 z-30 mx-auto max-w-md rounded-card border border-line bg-surface px-4 py-3 text-center text-sm shadow-sm"
        >
          {error}
        </p>
      ) : null}
    </>
  );
}

function HabitRow({
  habit,
  done,
  count,
  onToggle,
}: {
  habit: TodayHabit;
  done: boolean;
  count: number;
  onToggle: () => void;
}) {
  const targetHit = count >= habit.weeklyTarget;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={done}
      className={`tap flex w-full items-center gap-3 rounded-card border px-3 py-3 text-left transition-colors ${
        done
          ? "border-maple/30 bg-maple-tint"
          : "border-line bg-surface active:bg-moss-tint"
      }`}
    >
      <span
        aria-hidden
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
          done
            ? "border-maple bg-maple text-maple-ink"
            : "border-line text-transparent"
        }`}
      >
        <CheckIcon className="h-5 w-5" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium leading-tight">
          {habit.name}
        </span>
        {habit.why ? (
          <span className="mt-0.5 block truncate text-sm leading-snug text-muted">
            {habit.why}
          </span>
        ) : null}
      </span>

      <span className="shrink-0 text-right">
        <span className="block text-sm tabular-nums">
          <span
            className={
              targetHit ? "font-bold text-ginkgo" : "font-medium text-ink"
            }
          >
            {count}
          </span>
          <span className="text-muted">/{habit.weeklyTarget}</span>
        </span>
        <span className="block text-[10px] text-muted">this week</span>
      </span>
    </button>
  );
}
