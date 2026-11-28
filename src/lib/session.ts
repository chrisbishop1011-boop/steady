import "server-only";

import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";

import { isValidTimeZone, todayInTimeZone, type ISODate } from "./dates";

/** Set by <TimeZoneSync> on the client so the server can work out "today". */
export const TIMEZONE_COOKIE = "steady_tz";

/**
 * The single auth gate. Redirects signed-out visitors to the sign-in page
 * (and returns 404 for non-document requests). Called by every page, layout
 * and server action that touches habit data.
 */
export async function requireUserId(): Promise<string> {
  const { userId } = await auth.protect();
  return userId;
}

export async function getTimeZone(): Promise<string> {
  const store = await cookies();
  const tz = store.get(TIMEZONE_COOKIE)?.value;
  return isValidTimeZone(tz) ? tz : "UTC";
}

/** Today in the user's local timezone, falling back to UTC on a first visit. */
export async function getToday(): Promise<ISODate> {
  return todayInTimeZone(await getTimeZone());
}
