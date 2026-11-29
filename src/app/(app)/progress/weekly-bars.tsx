"use client";

import { useState } from "react";

import type { GardenProgress } from "@/components/garden";
import { formatShortDate, type ISODate } from "@/lib/dates";

export type WeekSummary = {
  start: ISODate;
  end: ISODate;
  percent: number;
  earned: number;
  target: number;
  avgEnergy: number | null;
  garden: GardenProgress;
};

function energyText(avgEnergy: number | null) {
  return avgEnergy === null ? "–" : avgEnergy.toFixed(1);
}

export function WeeklyBars({ weeks }: { weeks: WeekSummary[] }) {
  const [selected, setSelected] = useState(weeks.length - 1);
  const currentIndex = weeks.length - 1;
  const week = weeks[selected];
  const isCurrentWeek = selected === currentIndex;

  return (
    <figure className="mt-3 rounded-card border border-line bg-surface p-4">
      {/* Selected-week readout — the direct label, so no number sits on every bar. */}
      <figcaption
        aria-live="polite"
        className="flex items-baseline justify-between gap-3"
      >
        <span className="text-sm text-muted">
          {isCurrentWeek ? "This week" : `Week of ${formatShortDate(week.start)}`}
        </span>
        <span className="text-sm tabular-nums text-muted">
          <span className="display text-lg text-ink">{week.percent}%</span>
          {" · "}
          {week.earned}/{week.target}
          {" · "}
          <span className="text-koi">energy {energyText(week.avgEnergy)}</span>
        </span>
      </figcaption>

      {/* Two fills appear in this chart, so identity is never colour alone. */}
      <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-moss" />
          Past weeks
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-maple" />
          This week (last bar)
        </li>
      </ul>

      <div className="mt-3 flex gap-2">
        <div className="flex h-32 w-6 shrink-0 flex-col justify-between text-right text-[9px] tabular-nums text-muted">
          <span>100</span>
          <span>50</span>
          <span>0</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-32">
            <div
              aria-hidden
              className="absolute inset-0 flex flex-col justify-between"
            >
              <span className="h-px w-full bg-grid" />
              <span className="h-px w-full bg-grid" />
              <span className="h-px w-full bg-grid" />
            </div>

            <ol className="relative flex h-full items-end gap-[2px]">
              {weeks.map((entry, index) => {
                const isCurrent = index === currentIndex;

                return (
                  <li key={entry.start} className="flex h-full flex-1">
                    <button
                      type="button"
                      onClick={() => setSelected(index)}
                      aria-pressed={index === selected}
                      aria-label={`${
                        isCurrent
                          ? "This week"
                          : `Week of ${formatShortDate(entry.start)}`
                      }: ${entry.percent} percent, average energy ${energyText(
                        entry.avgEnergy,
                      )}`}
                      className="flex h-full w-full items-end"
                    >
                      <span
                        className={`w-full rounded-t-[4px] ${
                          entry.percent === 0
                            ? "bg-grid"
                            : isCurrent
                              ? "bg-maple"
                              : "bg-moss"
                        }`}
                        style={{ height: `max(${entry.percent}%, 2px)` }}
                      />
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Average energy under each bar, aligned to the same columns. */}
          <ol aria-hidden className="mt-1 flex gap-[2px]">
            {weeks.map((entry, index) => (
              <li
                key={entry.start}
                className={`flex-1 border-t pt-1 text-center text-[9px] tabular-nums ${
                  index === selected
                    ? "border-ink font-bold text-koi"
                    : "border-transparent text-muted"
                }`}
              >
                {energyText(entry.avgEnergy)}
              </li>
            ))}
          </ol>

          <div className="mt-1.5 flex justify-between text-[10px] text-muted">
            <span>{formatShortDate(weeks[0].start)}</span>
            <span>this week</span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-snug text-muted">
        Bars are the weekly score. The small number under each bar is that
        week&rsquo;s average energy, 1 to 5.
      </p>

      <details className="mt-3">
        <summary className="tap inline-flex items-center text-xs text-muted">
          View as table
        </summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead className="text-muted">
            <tr>
              <th scope="col" className="py-1 font-medium">
                Week of
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Score
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Ticks
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Energy
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {weeks.map((entry, index) => (
              <tr key={entry.start} className="border-t border-line">
                <td className="py-1.5">
                  {formatShortDate(entry.start)}
                  {index === currentIndex ? " (this week)" : ""}
                </td>
                <td className="py-1.5 text-right">{entry.percent}%</td>
                <td className="py-1.5 text-right text-muted">
                  {entry.earned}/{entry.target}
                </td>
                <td className="py-1.5 text-right text-muted">
                  {energyText(entry.avgEnergy)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
