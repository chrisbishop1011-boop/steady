"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { HabitsIcon, ProgressIcon, TodayIcon } from "./icons";

const TABS = [
  { href: "/today", label: "Today", Icon: TodayIcon },
  { href: "/habits", label: "Habits", Icon: HabitsIcon },
  { href: "/progress", label: "Progress", Icon: ProgressIcon },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pad-bottom-safe backdrop-blur"
    >
      <ul className="mx-auto flex max-w-md">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);

          return (
            <li key={href} className="flex-1 p-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`tap flex flex-col items-center justify-center gap-1 rounded-field py-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "bg-moss-tint text-moss"
                    : "text-muted active:bg-moss-tint"
                }`}
              >
                <Icon className="h-6 w-6" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
