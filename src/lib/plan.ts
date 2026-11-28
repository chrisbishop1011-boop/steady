import { z } from "zod";

import { CATEGORIES } from "./categories";

/** The exact JSON shape the model must return. */
export const PlanHabitSchema = z.object({
  category: z.enum(CATEGORIES),
  name: z.string().min(1).max(40),
  why: z.string().max(60),
  weekly_target: z.number().int().min(1).max(7),
});

export const PlanSchema = z.object({
  summary: z.string().min(1),
  habits: z.array(PlanHabitSchema).min(1).max(12),
});

export type PlanHabit = z.infer<typeof PlanHabitSchema>;
export type Plan = z.infer<typeof PlanSchema>;

export const SUMMARY_MAX_WORDS = 60;

/** Trims a long summary rather than failing the whole generation over it. */
export function clampSummary(summary: string): string {
  const words = summary.trim().split(/\s+/);
  if (words.length <= SUMMARY_MAX_WORDS) return summary.trim();
  return `${words.slice(0, SUMMARY_MAX_WORDS).join(" ")}…`;
}

/**
 * Shape checks the JSON schema can't express. Returns human-readable issues
 * that get fed back to the model on the single retry.
 */
export function planIssues(plan: Plan, expectedCount: number): string[] {
  const issues: string[] = [];

  if (plan.habits.length !== expectedCount) {
    issues.push(
      `The plan has ${plan.habits.length} habits but must have exactly ${expectedCount}.`,
    );
  }

  for (const category of CATEGORIES) {
    const count = plan.habits.filter(
      (habit) => habit.category === category,
    ).length;

    if (count === 0) {
      issues.push(`${category} has no habit. Every category needs 1 or 2.`);
    } else if (count > 2) {
      issues.push(`${category} has ${count} habits. The maximum is 2.`);
    }
  }

  return issues;
}
