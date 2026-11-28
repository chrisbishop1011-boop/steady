import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import type { AnswerMap } from "@/lib/questions";

/** The five life areas. Order here is the order they render in. */
export const categoryEnum = pgEnum("category", [
  "Rest",
  "Move",
  "Fuel",
  "People",
  "Play",
]);

export const habits = pgTable(
  "habits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Clerk user id, e.g. user_2abc... */
    userId: text("user_id").notNull(),
    category: categoryEnum("category").notNull(),
    name: text("name").notNull(),
    why: text("why").notNull().default(""),
    /** 1-7 days per week */
    weeklyTarget: smallint("weekly_target").notNull().default(7),
    sortOrder: integer("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("habits_user_active_idx").on(t.userId, t.active)],
);

export const habitLogs = pgTable(
  "habit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    habitId: uuid("habit_id")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    /** The user's *local* date, YYYY-MM-DD. Stored as a plain date, never a timestamp. */
    date: date("date").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("habit_logs_user_habit_date_key").on(t.userId, t.habitId, t.date),
    index("habit_logs_user_date_idx").on(t.userId, t.date),
  ],
);

export const dayLogs = pgTable(
  "day_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    date: date("date").notNull(),
    /** 1-5, or null if the user hasn't said. */
    energy: smallint("energy"),
    bestMoment: text("best_moment"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("day_logs_user_date_key").on(t.userId, t.date),
    index("day_logs_user_date_idx").on(t.userId, t.date),
  ],
);

/** One row per user: the quiz answers, and the plan summary once accepted. */
export const onboarding = pgTable("onboarding", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Unique so answers can be upserted as they're given. */
  userId: text("user_id").notNull().unique(),
  answers: jsonb("answers").$type<AnswerMap>().notNull().default({}),
  summary: text("summary"),
  /** Null until the user accepts a plan. */
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Habit = typeof habits.$inferSelect;
export type HabitLog = typeof habitLogs.$inferSelect;
export type DayLog = typeof dayLogs.$inferSelect;
export type Onboarding = typeof onboarding.$inferSelect;
