/**
 * Every date in Steady is a plain `YYYY-MM-DD` string in the *user's* local
 * timezone. All arithmetic below runs at UTC midnight so it can never be
 * shifted by the server's own timezone or by daylight saving.
 */
export type ISODate = string;

const MS_PER_DAY = 86_400_000;
const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const WEEKDAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEKDAY_INITIALS = ["M", "T", "W", "T", "F", "S", "S"];
const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function epoch(iso: ISODate): number {
  return Date.parse(`${iso}T00:00:00Z`);
}

export function toISODate(ms: number): ISODate {
  return new Date(ms).toISOString().slice(0, 10);
}

export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== "string" || !ISO_PATTERN.test(value)) return false;
  const ms = epoch(value);
  // Rejects things like 2026-02-31 that parse but roll over.
  return Number.isFinite(ms) && toISODate(ms) === value;
}

export function addDays(iso: ISODate, days: number): ISODate {
  return toISODate(epoch(iso) + days * MS_PER_DAY);
}

export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((epoch(a) - epoch(b)) / MS_PER_DAY);
}

/** 0 = Monday ... 6 = Sunday. */
export function weekdayIndex(iso: ISODate): number {
  return (new Date(epoch(iso)).getUTCDay() + 6) % 7;
}

/** The Monday of the week containing `iso`. */
export function startOfWeek(iso: ISODate): ISODate {
  return addDays(iso, -weekdayIndex(iso));
}

/** The seven dates Mon..Sun of the week containing `iso`. */
export function weekDates(iso: ISODate): ISODate[] {
  const monday = startOfWeek(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function isValidTimeZone(tz: string | undefined | null): tz is string {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Today's date as the user in `timeZone` would write it. */
export function todayInTimeZone(timeZone: string): ISODate {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "01";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** "Fri 28 Nov" */
export function formatDayAndMonth(iso: ISODate): string {
  const d = new Date(epoch(iso));
  return `${WEEKDAYS_SHORT[weekdayIndex(iso)]} ${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}

/** "28 Nov" */
export function formatShortDate(iso: ISODate): string {
  const d = new Date(epoch(iso));
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}

/** "Today" / "Yesterday", else null. */
export function relativeDayLabel(iso: ISODate, today: ISODate): string | null {
  if (iso === today) return "Today";
  if (iso === addDays(today, -1)) return "Yesterday";
  return null;
}

export function weekdayInitial(index: number): string {
  return WEEKDAY_INITIALS[index] ?? "";
}

export function weekdayShort(index: number): string {
  return WEEKDAYS_SHORT[index] ?? "";
}
