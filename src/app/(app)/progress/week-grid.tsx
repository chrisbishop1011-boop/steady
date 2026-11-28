import { weekdayInitial, weekdayShort, type ISODate } from "@/lib/dates";

export type GridRow = {
  id: string;
  name: string;
  weeklyTarget: number;
  count: number;
  cells: boolean[];
};

export function WeekGrid({
  rows,
  dates,
  todayIndex,
}: {
  rows: GridRow[];
  dates: ISODate[];
  todayIndex: number;
}) {
  return (
    <div className="mt-3 rounded-card border border-line bg-surface p-3">
      <table className="w-full table-fixed border-separate border-spacing-0">
        <caption className="sr-only">
          Habits ticked each day this week, Monday to Sunday
        </caption>

        <colgroup>
          <col style={{ width: "35%" }} />
          {dates.map((date) => (
            <col key={date} style={{ width: "8%" }} />
          ))}
          <col style={{ width: "9%" }} />
        </colgroup>

        <thead>
          <tr>
            <th scope="col" className="sr-only">
              Habit
            </th>
            {dates.map((date, index) => (
              <th
                key={date}
                scope="col"
                className={`pb-2 text-center text-[11px] ${
                  index === todayIndex
                    ? "font-bold text-moss"
                    : "font-medium text-muted"
                }`}
              >
                <span aria-hidden>{weekdayInitial(index)}</span>
                <span className="sr-only">
                  {weekdayShort(index)}
                  {index === todayIndex ? " (today)" : ""}
                </span>
              </th>
            ))}
            <th scope="col" className="sr-only">
              Done this week
            </th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th
                scope="row"
                className="truncate py-1 pr-2 text-left text-[13px] font-medium"
              >
                {row.name}
              </th>

              {row.cells.map((done, index) => (
                <td key={dates[index]} className="py-1 text-center align-middle">
                  <span
                    aria-hidden
                    className={`mx-auto block h-6 w-6 rounded-[7px] border ${
                      done
                        ? "border-maple bg-maple"
                        : index > todayIndex
                          ? "border-dashed border-line"
                          : "border-line bg-bg"
                    }`}
                  />
                  <span className="sr-only">
                    {weekdayShort(index)}: {done ? "done" : "not done"}
                  </span>
                </td>
              ))}

              <td className="py-1 text-right text-[11px] tabular-nums">
                <span
                  className={
                    row.count >= row.weeklyTarget
                      ? "font-bold text-ginkgo"
                      : "font-medium text-ink"
                  }
                >
                  {row.count}
                </span>
                <span className="text-muted">/{row.weeklyTarget}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
