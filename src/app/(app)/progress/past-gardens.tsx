import { Garden } from "@/components/garden";
import { formatShortDate } from "@/lib/dates";

import type { WeekSummary } from "./weekly-bars";

/**
 * The last twelve weeks as thumbnails. Scrolls sideways with the most recent
 * week last, so the strip reads left to right like the bar chart above it.
 */
export function PastGardens({ weeks }: { weeks: WeekSummary[] }) {
  return (
    <div className="-mx-4 mt-3 overflow-x-auto px-4 pb-1">
      <ol className="flex w-max gap-2.5">
        {weeks.map((week, index) => {
          const current = index === weeks.length - 1;

          return (
            <li key={week.start} className="w-[104px] shrink-0">
              <div
                className={`overflow-hidden rounded-field border ${
                  current ? "border-moss" : "border-line"
                }`}
              >
                <Garden
                  progress={week.garden}
                  detail="compact"
                  className="block h-16 w-full"
                  title={`Garden for the week of ${formatShortDate(week.start)}`}
                />
              </div>
              <p className="mt-1.5 text-center text-[11px] text-muted">
                {current ? "This week" : formatShortDate(week.start)}
              </p>
              <p className="text-center text-sm tabular-nums">
                {week.percent}%
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
