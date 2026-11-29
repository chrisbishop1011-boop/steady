import { CATEGORIES, type Category } from "./categories";
import { addDays, type ISODate } from "./dates";

export type ScoreRow = { weeklyTarget: number; count: number };

export type WeeklyScore = {
  /** Sum of min(done, target). */
  earned: number;
  /** Sum of targets. */
  target: number;
  /** 0-100, rounded. 0 when there is nothing to aim at. */
  percent: number;
};

/** Weekly score = sum(min(done, target)) / sum(targets). */
export function weeklyScore(rows: ScoreRow[]): WeeklyScore {
  let earned = 0;
  let target = 0;

  for (const row of rows) {
    const t = Math.max(0, row.weeklyTarget);
    target += t;
    earned += Math.min(Math.max(0, row.count), t);
  }

  return {
    earned,
    target,
    percent: target > 0 ? Math.round((earned / target) * 100) : 0,
  };
}

/**
 * Length of the unbroken run of days that have at least one habit logged,
 * ending on the day *before* `date`.
 *
 * The screen adds 1 when the displayed day itself has a log, so a morning with
 * nothing ticked yet still shows the run that ended yesterday rather than 0.
 */
export function streakEndingBefore(
  loggedDates: ReadonlySet<ISODate>,
  date: ISODate,
  maxDays = 3650,
): number {
  let run = 0;
  let cursor = addDays(date, -1);

  while (run < maxDays && loggedDates.has(cursor)) {
    run += 1;
    cursor = addDays(cursor, -1);
  }

  return run;
}

/**
 * How far each category got this week, 0 to 1. A category with no habits
 * sits at 0 — the garden shows it as bare ground rather than hiding it.
 */
export function categoryProgress(
  habits: { category: Category; weeklyTarget: number; count: number }[],
): Record<Category, number> {
  const progress = {} as Record<Category, number>;

  for (const category of CATEGORIES) {
    const rows = habits.filter((habit) => habit.category === category);
    const { percent } = weeklyScore(rows);
    progress[category] = percent / 100;
  }

  return progress;
}

export function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}
