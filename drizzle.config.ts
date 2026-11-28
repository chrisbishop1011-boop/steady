import { loadEnvFile } from "node:process";

import { defineConfig } from "drizzle-kit";

// Next.js reads .env.local on its own; drizzle-kit needs a nudge.
try {
  loadEnvFile(".env.local");
} catch {
  // Fine — the variable may already be in the environment (e.g. on CI).
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  strict: true,
  verbose: true,
});
