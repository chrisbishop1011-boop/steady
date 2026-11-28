"use client";

import { useActionState, useEffect } from "react";

import { saveHabit, type HabitFormState } from "@/actions/habits";
import { CATEGORIES } from "@/lib/categories";

import type { HabitRecord } from "./habits-screen";

const TARGETS = [1, 2, 3, 4, 5, 6, 7];

const INITIAL: HabitFormState = { status: "idle" };

export function HabitForm({
  habit,
  onDone,
}: {
  habit?: HabitRecord;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(saveHabit, INITIAL);

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  return (
    <form
      action={formAction}
      className="rounded-card border border-line bg-surface p-4"
    >
      {habit ? <input type="hidden" name="id" value={habit.id} /> : null}

      <h3 className="display text-base">
        {habit ? "Edit habit" : "New habit"}
      </h3>

      <div className="mt-4">
        <label htmlFor="category" className="text-sm text-muted">
          Category
        </label>
        <select
          id="category"
          name="category"
          defaultValue={habit?.category ?? "Rest"}
          className="tap mt-1.5 w-full rounded-field border border-line bg-bg px-3 text-base"
        >
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3">
        <label htmlFor="name" className="text-sm text-muted">
          Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={60}
          defaultValue={habit?.name ?? ""}
          placeholder="Lights out by 10:30"
          autoComplete="off"
          className="tap mt-1.5 w-full rounded-field border border-line bg-bg px-3 text-base placeholder:text-muted"
        />
      </div>

      <div className="mt-3">
        <label htmlFor="why" className="text-sm text-muted">
          Why <span className="text-muted">(optional)</span>
        </label>
        <input
          id="why"
          name="why"
          type="text"
          maxLength={120}
          defaultValue={habit?.why ?? ""}
          placeholder="So mornings stop being a fight"
          autoComplete="off"
          className="tap mt-1.5 w-full rounded-field border border-line bg-bg px-3 text-base placeholder:text-muted"
        />
      </div>

      <fieldset className="mt-3">
        <legend className="text-sm text-muted">Days per week</legend>
        <div className="mt-1.5 flex overflow-hidden rounded-field border border-line bg-bg">
          {TARGETS.map((value) => (
            <label
              key={value}
              className="flex-1 border-l border-line first:border-l-0"
            >
              <input
                type="radio"
                name="weeklyTarget"
                value={value}
                defaultChecked={(habit?.weeklyTarget ?? 5) === value}
                className="peer sr-only"
              />
              <span className="tap flex cursor-pointer items-center justify-center text-sm tabular-nums text-muted peer-checked:bg-moss peer-checked:font-medium peer-checked:text-moss-ink">
                {value}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {state.status === "error" ? (
        <p role="alert" className="mt-3 text-sm text-maple">
          {state.message}
        </p>
      ) : null}

      <div className="mt-5 flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="tap flex-1 rounded-field bg-moss px-4 font-medium text-moss-ink disabled:opacity-50"
        >
          {pending ? "Saving…" : habit ? "Save changes" : "Add habit"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="tap rounded-field border border-line px-4 text-muted"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
