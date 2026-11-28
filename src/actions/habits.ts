"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { habits } from "@/db/schema";
import { isCategory } from "@/lib/categories";
import { requireUserId } from "@/lib/session";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NAME_MAX = 60;
const WHY_MAX = 120;

export type HabitFormState =
  | { status: "idle" }
  | { status: "success"; mode: "created" | "updated" }
  | { status: "error"; message: string };

function revalidateScreens() {
  revalidatePath("/habits");
  revalidatePath("/today");
  revalidatePath("/progress");
}

function fail(message: string): HabitFormState {
  return { status: "error", message };
}

/** Handles both add and edit — an `id` field in the form means edit. */
export async function saveHabit(
  _previous: HabitFormState,
  formData: FormData,
): Promise<HabitFormState> {
  const userId = await requireUserId();

  const id = (formData.get("id") as string | null)?.trim() || null;
  const category = formData.get("category");
  const name = ((formData.get("name") as string | null) ?? "").trim();
  const why = ((formData.get("why") as string | null) ?? "").trim();
  const weeklyTarget = Number(formData.get("weeklyTarget"));

  if (!isCategory(category)) return fail("Pick a category.");
  if (name.length === 0) return fail("Give the habit a name.");
  if (name.length > NAME_MAX) return fail(`Keep the name under ${NAME_MAX} characters.`);
  if (why.length > WHY_MAX) return fail(`Keep the why under ${WHY_MAX} characters.`);
  if (!Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 7) {
    return fail("Weekly target must be between 1 and 7.");
  }

  if (id) {
    if (!UUID_PATTERN.test(id)) return fail("Habit not found.");

    const updated = await db()
      .update(habits)
      .set({ category, name, why, weeklyTarget })
      .where(and(eq(habits.id, id), eq(habits.userId, userId)))
      .returning({ id: habits.id });

    if (updated.length === 0) return fail("Habit not found.");

    revalidateScreens();
    return { status: "success", mode: "updated" };
  }

  const [{ next } = { next: 0 }] = await db()
    .select({ next: sql<number>`coalesce(max(${habits.sortOrder}), -1) + 1` })
    .from(habits)
    .where(eq(habits.userId, userId));

  await db().insert(habits).values({
    userId,
    category,
    name,
    why,
    weeklyTarget,
    sortOrder: Number(next) || 0,
  });

  revalidateScreens();
  return { status: "success", mode: "created" };
}

/** Archive (active = false) or restore a habit. Logs are always kept. */
export async function setHabitActive(formData: FormData): Promise<void> {
  const userId = await requireUserId();

  const id = (formData.get("id") as string | null)?.trim() ?? "";
  const active = formData.get("active") === "true";

  if (!UUID_PATTERN.test(id)) throw new Error("Habit not found");

  await db()
    .update(habits)
    .set({ active })
    .where(and(eq(habits.id, id), eq(habits.userId, userId)));

  revalidateScreens();
}
