"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const COOKIE = "steady_tz";
const SAFE_TZ = /^[A-Za-z0-9_+\-/]+$/;
const ONE_YEAR = 60 * 60 * 24 * 365;

function readCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((pair) => pair.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Server components need the user's timezone to know what "today" is. We park
 * it in a cookie, then refresh once if the server guessed a different day —
 * which only happens on a first visit or after travelling.
 */
export function TimeZoneSync({ serverToday }: { serverToday: string }) {
  const router = useRouter();

  useEffect(() => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!timeZone || !SAFE_TZ.test(timeZone)) return;
    if (readCookie(COOKIE) === timeZone) return;

    document.cookie = `${COOKIE}=${timeZone}; path=/; max-age=${ONE_YEAR}; samesite=lax`;

    if (localToday() !== serverToday) {
      router.refresh();
    }
  }, [router, serverToday]);

  return null;
}
