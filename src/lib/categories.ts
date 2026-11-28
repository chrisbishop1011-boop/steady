export const CATEGORIES = ["Rest", "Move", "Fuel", "People", "Play"] as const;

export type Category = (typeof CATEGORIES)[number];

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

export function categoryRank(category: Category): number {
  return CATEGORIES.indexOf(category);
}
