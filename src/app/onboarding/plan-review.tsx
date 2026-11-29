"use client";

import { useRef, useState, useTransition } from "react";

import { acceptPlan } from "@/actions/onboarding";
import {
  EMPTY_GARDEN,
  Garden,
  GardenLegend,
  LITERAL_PALETTE,
} from "@/components/garden";
import { CloseIcon } from "@/components/icons";
import { BalancePointMark } from "@/components/logo";
import { CATEGORIES } from "@/lib/categories";
import type { Plan, PlanHabit } from "@/lib/plan";
import {
  downloadBlob,
  fontStacks,
  renderShareCard,
} from "@/lib/share-card";

/** Staged fade-in: garden, then summary, then the habits. */
const REVEAL = "animate-[garden-grow_600ms_ease-out_both]";

export function PlanReview({
  plan,
  existingHabitCount,
  onRegenerate,
  onSwap,
}: {
  plan: Plan;
  existingHabitCount: number;
  onRegenerate: () => void;
  /** Supplied once swapping exists; the button is hidden until then. */
  onSwap?: (habit: PlanHabit) => void;
}) {
  const [habits, setHabits] = useState<PlanHabit[]>(plan.habits);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pending, startTransition] = useTransition();

  const shareRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  function remove(target: PlanHabit) {
    setHabits((current) => current.filter((habit) => habit !== target));
  }

  function start() {
    startTransition(async () => {
      setError(null);
      try {
        await acceptPlan({ summary: plan.summary, habits });
      } catch (cause) {
        if (
          cause &&
          typeof cause === "object" &&
          "digest" in cause &&
          typeof cause.digest === "string" &&
          cause.digest.startsWith("NEXT_REDIRECT")
        ) {
          throw cause;
        }
        setError("Couldn't save your plan. Please try again.");
      }
    });
  }

  async function saveImage() {
    setSaving(true);
    setError(null);

    try {
      const svg = shareRef.current?.querySelector("svg");
      if (!svg) throw new Error("no garden");

      const blob = await renderShareCard({
        svg: svg as SVGSVGElement,
        title: "My Steady plan",
        habitNames: habits.map((habit) => habit.name),
        ...fontStacks(rootRef.current),
      });

      downloadBlob(blob, "steady-plan.png");
    } catch {
      setError("Couldn't build the image on this device.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div ref={rootRef} className="min-h-dvh bg-bg">
      <header className="border-b border-header-line bg-header px-4 pb-5 text-header-ink pad-top-safe">
        <div className="mx-auto flex max-w-md items-start gap-3">
          <BalancePointMark className="mt-0.5 h-9 w-9 shrink-0" tone="on-moss" />
          <div>
            <p className="text-xs text-header-ink-soft">Your starter plan</p>
            <h1 className="display mt-1 text-2xl">Here&rsquo;s what I noticed</h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pb-44 pt-5">
        {/* The garden as it starts: bare ground waiting for the week. */}
        <section className={REVEAL}>
          <div className="overflow-hidden rounded-card border border-line">
            <Garden
              progress={EMPTY_GARDEN}
              className="block h-44 w-full"
              title="Your garden, at the start of the week"
            />
          </div>
          <p className="mt-2.5 px-1 text-center text-xs leading-relaxed text-muted">
            This is your garden. Every habit you tick this week grows a part
            of it.
          </p>
          <GardenLegend progress={EMPTY_GARDEN} className="mt-3" />
        </section>

        <p
          className={`mt-7 rounded-card border border-line bg-surface p-4 text-[15px] leading-relaxed ${REVEAL}`}
          style={{ animationDelay: "160ms" }}
        >
          {plan.summary}
        </p>

        <div className={REVEAL} style={{ animationDelay: "320ms" }}>
          {CATEGORIES.map((category) => {
            const rows = habits.filter((habit) => habit.category === category);
            if (rows.length === 0) return null;

            return (
              <section key={category} className="mt-7">
                <h2 className="display px-1 text-sm text-muted">{category}</h2>
                <ul className="mt-2.5 space-y-2.5">
                  {rows.map((habit, position) => (
                    <li
                      key={`${category}-${position}-${habit.name}`}
                      className="rounded-card border border-line bg-surface px-4 py-3"
                    >
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium leading-snug">
                            {habit.name}
                          </p>
                          {habit.why ? (
                            <p className="mt-0.5 text-sm leading-snug text-muted">
                              {habit.why}
                            </p>
                          ) : null}
                          <p className="mt-1.5 text-xs text-moss">
                            {habit.weekly_target}× per week
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(habit)}
                          aria-label={`Remove ${habit.name}`}
                          className="tap -mr-2 -mt-1 flex items-center justify-center rounded-field text-muted active:bg-moss-tint"
                        >
                          <CloseIcon className="h-5 w-5" />
                        </button>
                      </div>

                      {onSwap ? (
                        <button
                          type="button"
                          onClick={() => onSwap(habit)}
                          className="tap mt-1 text-sm font-medium text-moss underline"
                        >
                          Swap
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        {habits.length === 0 ? (
          <p className="mt-8 text-center text-sm text-muted">
            You&rsquo;ve removed every habit. Regenerate for a fresh plan, or
            add your own later on the Habits screen.
          </p>
        ) : null}

        {existingHabitCount > 0 ? (
          <p className="mt-7 px-1 text-xs leading-relaxed text-muted">
            These will be added alongside the {existingHabitCount} habit
            {existingHabitCount === 1 ? "" : "s"} you already have. Nothing is
            replaced.
          </p>
        ) : null}

        <button
          type="button"
          onClick={() => void saveImage()}
          disabled={saving || habits.length === 0}
          className="tap mt-7 w-full rounded-field border border-line px-6 text-muted disabled:opacity-40"
        >
          {saving ? "Building the image…" : "Save image"}
        </button>
      </main>

      {/* Off-screen copy with literal colours, for the share card only. */}
      <div
        ref={shareRef}
        aria-hidden
        className="pointer-events-none fixed -left-[9999px] top-0 h-[600px] w-[960px]"
      >
        <Garden
          progress={EMPTY_GARDEN}
          palette={LITERAL_PALETTE}
          className="h-[600px] w-[960px]"
        />
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-bg/95 px-4 pt-3 pad-bottom-safe backdrop-blur">
        <div className="mx-auto max-w-md">
          {error ? (
            <p role="alert" className="mb-2 text-center text-sm text-maple">
              {error}
            </p>
          ) : null}

          <button
            type="button"
            onClick={start}
            disabled={pending || habits.length === 0}
            className="tap w-full rounded-field bg-moss px-6 font-medium text-moss-ink disabled:opacity-40"
          >
            {pending ? "Saving…" : "Start with this plan"}
          </button>

          <button
            type="button"
            onClick={onRegenerate}
            disabled={pending}
            className="tap mt-2 w-full rounded-field border border-line px-6 text-muted disabled:opacity-40"
          >
            Regenerate
          </button>
        </div>
      </div>
    </div>
  );
}
