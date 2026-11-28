"use client";

import { UserButton } from "@clerk/nextjs";
import { useCallback, useState } from "react";

import { setHabitActive } from "@/actions/habits";
import { retakeQuiz } from "@/actions/onboarding";
import { AppHeader } from "@/components/app-header";
import {
  ArchiveIcon,
  PencilIcon,
  PlusIcon,
  RestoreIcon,
  SparkIcon,
} from "@/components/icons";
import { CATEGORIES, type Category } from "@/lib/categories";

import { HabitForm } from "./habit-form";

export type HabitRecord = {
  id: string;
  category: Category;
  name: string;
  why: string;
  weeklyTarget: number;
  active: boolean;
};

export function HabitsScreen({ habits }: { habits: HabitRecord[] }) {
  /** null = closed, "new" = add form, otherwise the habit id being edited. */
  const [editing, setEditing] = useState<string | null>(null);

  const close = useCallback(() => setEditing(null), []);

  const active = habits.filter((habit) => habit.active);
  const archived = habits.filter((habit) => !habit.active);

  return (
    <>
      <AppHeader
        title="Habits"
        subtitle={`${active.length} active`}
        action={<UserButton />}
      />

      <main className="mx-auto max-w-md px-4 pt-5">
        {editing === "new" ? (
          <HabitForm key="new" onDone={close} />
        ) : (
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="tap flex w-full items-center justify-center gap-2 rounded-card border border-dashed border-line font-medium text-muted active:bg-moss-tint"
          >
            <PlusIcon className="h-5 w-5" />
            New habit
          </button>
        )}

        {active.length === 0 && editing !== "new" ? (
          <p className="mt-6 text-center text-sm leading-relaxed text-muted">
            Nothing active right now. Add one below, or retake the quiz for a
            fresh plan.
          </p>
        ) : null}

        {CATEGORIES.map((category) => {
          const rows = active.filter((habit) => habit.category === category);
          if (rows.length === 0) return null;

          return (
            <section key={category} className="mt-7">
              <h2 className="display px-1 text-sm text-muted">{category}</h2>
              <ul className="mt-2.5 space-y-2.5">
                {rows.map((habit) =>
                  editing === habit.id ? (
                    <li key={habit.id}>
                      <HabitForm key={habit.id} habit={habit} onDone={close} />
                    </li>
                  ) : (
                    <li key={habit.id}>
                      <HabitListItem
                        habit={habit}
                        onEdit={() => setEditing(habit.id)}
                      />
                    </li>
                  ),
                )}
              </ul>
            </section>
          );
        })}

        {archived.length > 0 ? (
          <section className="mt-10">
            <h2 className="display px-1 text-sm text-muted">Archived</h2>
            <p className="mt-1 px-1 text-xs text-muted">
              Hidden from Today. Past ticks are kept.
            </p>
            <ul className="mt-2.5 space-y-2.5">
              {archived.map((habit) => (
                <li
                  key={habit.id}
                  className="flex items-center gap-3 rounded-card border border-line bg-bg px-4 py-2.5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-muted">
                      {habit.name}
                    </span>
                    <span className="block text-xs text-muted">
                      {habit.category} · {habit.weeklyTarget}× per week
                    </span>
                  </span>
                  <ActiveToggleButton
                    habit={habit}
                    active
                    label={`Restore ${habit.name}`}
                  >
                    <RestoreIcon className="h-5 w-5" />
                  </ActiveToggleButton>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-12 rounded-card border border-line bg-surface p-4 text-center">
          <h2 className="display text-base">Starting over?</h2>
          <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-muted">
            Retake the twenty questions and we&rsquo;ll build a fresh plan.
            Your current habits and history stay exactly as they are.
          </p>
          <form action={retakeQuiz}>
            <button
              type="submit"
              className="tap mt-4 inline-flex items-center justify-center gap-2 rounded-field border border-moss px-5 font-medium text-moss active:bg-moss-tint"
            >
              <SparkIcon className="h-4 w-4" />
              Retake the quiz
            </button>
          </form>
        </section>
      </main>
    </>
  );
}

function HabitListItem({
  habit,
  onEdit,
}: {
  habit: HabitRecord;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-card border border-line bg-surface px-3 py-2.5">
      <span className="min-w-0 flex-1 pl-1">
        <span className="block truncate font-medium leading-tight">
          {habit.name}
        </span>
        {habit.why ? (
          <span className="mt-0.5 block truncate text-sm text-muted">
            {habit.why}
          </span>
        ) : null}
        <span className="mt-0.5 block text-xs text-moss">
          {habit.weeklyTarget}× per week
        </span>
      </span>

      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${habit.name}`}
        className="tap flex items-center justify-center rounded-field text-muted active:bg-moss-tint"
      >
        <PencilIcon className="h-5 w-5" />
      </button>

      <ActiveToggleButton
        habit={habit}
        active={false}
        label={`Archive ${habit.name}`}
      >
        <ArchiveIcon className="h-5 w-5" />
      </ActiveToggleButton>
    </div>
  );
}

function ActiveToggleButton({
  habit,
  active,
  label,
  children,
}: {
  habit: HabitRecord;
  active: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <form action={setHabitActive}>
      <input type="hidden" name="id" value={habit.id} />
      <input type="hidden" name="active" value={String(active)} />
      <button
        type="submit"
        aria-label={label}
        className="tap flex items-center justify-center rounded-field text-muted active:bg-moss-tint"
      >
        {children}
      </button>
    </form>
  );
}
