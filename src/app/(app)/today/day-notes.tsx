"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { setBestMoment, setEnergy } from "@/actions/logs";
import type { ISODate } from "@/lib/dates";

const ENERGY_LEVELS = [1, 2, 3, 4, 5] as const;

const ENERGY_LABELS: Record<number, string> = {
  1: "Running on empty",
  2: "Low",
  3: "Steady",
  4: "Good",
  5: "Full of it",
};

export function DayNotes({
  date,
  energy,
  bestMoment,
}: {
  date: ISODate;
  energy: number | null;
  bestMoment: string;
}) {
  const [level, setLevel] = useState<number | null>(energy);
  const [text, setText] = useState(bestMoment);
  const [saved, setSaved] = useState(false);
  const [, startTransition] = useTransition();

  const committed = useRef(bestMoment);
  const inputRef = useRef<HTMLInputElement>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  function flashSaved() {
    setSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 1800);
  }

  function chooseEnergy(value: number) {
    // Tapping the selected pill again clears it.
    const nextLevel = level === value ? null : value;
    setLevel(nextLevel);

    startTransition(async () => {
      try {
        await setEnergy({ date, energy: nextLevel });
        flashSaved();
      } catch {
        setLevel(level);
      }
    });
  }

  function commitBestMoment() {
    const value = text.trim();
    if (value === committed.current.trim()) return;

    committed.current = value;
    startTransition(async () => {
      try {
        await setBestMoment({ date, bestMoment: value });
        flashSaved();
      } catch {
        committed.current = "";
      }
    });
  }

  return (
    <section className="mt-8 rounded-card border border-line bg-surface p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="display text-sm text-muted">How was today?</h2>
        <span
          role="status"
          aria-live="polite"
          className={`text-[11px] text-moss transition-opacity duration-200 ${
            saved ? "opacity-100" : "opacity-0"
          }`}
        >
          Saved
        </span>
      </div>

      <fieldset className="mt-3">
        <legend className="text-sm text-muted">Energy</legend>
        <div className="mt-2 flex gap-2">
          {ENERGY_LEVELS.map((value) => {
            const active = level === value;

            return (
              <button
                key={value}
                type="button"
                onClick={() => chooseEnergy(value)}
                aria-pressed={active}
                aria-label={`Energy ${value} — ${ENERGY_LABELS[value]}`}
                className={`tap flex-1 rounded-field border text-base tabular-nums transition-colors ${
                  active
                    ? "border-koi bg-koi font-medium text-surface"
                    : "border-line bg-bg text-muted active:bg-koi-tint"
                }`}
              >
                {value}
              </button>
            );
          })}
        </div>
        <p className="mt-2 min-h-5 text-xs text-muted">
          {level ? ENERGY_LABELS[level] : "Tap a number if you feel like it."}
        </p>
      </fieldset>

      <form
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault();
          inputRef.current?.blur();
        }}
      >
        <label htmlFor="best-moment" className="text-sm text-muted">
          Best moment today
        </label>
        <input
          ref={inputRef}
          id="best-moment"
          name="bestMoment"
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onBlur={commitBestMoment}
          maxLength={500}
          enterKeyHint="done"
          autoComplete="off"
          placeholder="One good thing…"
          className="tap mt-2 w-full rounded-field border border-line bg-bg px-3 text-base placeholder:text-muted"
        />
      </form>
    </section>
  );
}
