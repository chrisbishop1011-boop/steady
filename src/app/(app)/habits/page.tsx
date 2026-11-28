import type { Metadata } from "next";

import type { Category } from "@/lib/categories";
import { listHabits } from "@/lib/queries";
import { requireUserId } from "@/lib/session";

import { HabitsScreen } from "./habits-screen";

export const metadata: Metadata = { title: "Habits" };

export default async function HabitsPage() {
  const userId = await requireUserId();
  const habits = await listHabits(userId, { includeArchived: true });

  return (
    <HabitsScreen
      habits={habits.map((habit) => ({
        id: habit.id,
        category: habit.category as Category,
        name: habit.name,
        why: habit.why,
        weeklyTarget: habit.weeklyTarget,
        active: habit.active,
      }))}
    />
  );
}
