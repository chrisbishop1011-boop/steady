# Steady

A mobile-first habit tracker PWA. Five categories — Rest, Move, Fuel, People,
Play — a weekly target per habit, and a daily check-in that takes about fifteen
seconds.

Next.js 15 (App Router) · TypeScript · Tailwind v4 · Clerk · Neon Postgres via
Drizzle · deployed on Vercel. No separate backend: everything goes through
server actions.

---

## 1. Install the dependencies

Open PowerShell in this folder and run:

```powershell
npm install
```

`npm install` reads `package.json` and downloads every library the project
needs into a local `node_modules` folder. Run it once now, and again whenever
you pull changes that add a dependency.

---

## 2. Environment variables

Copy the template to the file Next.js actually reads:

```powershell
Copy-Item .env.example .env.local
```

`Copy-Item` is PowerShell's copy command. `.env.local` is git-ignored, so your
real keys never get committed.

Then open `.env.local` and fill in these values.

| Variable | Where it comes from | What it does |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk dashboard → your app → **API keys** | Identifies your Clerk app to the browser. Safe to expose. |
| `CLERK_SECRET_KEY` | Same page, **Secret keys** | Lets the server verify sessions. Never commit this. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Set to `/sign-in` | Uses the sign-in page in this repo instead of Clerk's hosted one. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Set to `/sign-up` | Same, for sign-up. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | Set to `/today` | Where people land after signing in. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Set to `/today` | Where people land after signing up. |
| `ANTHROPIC_API_KEY` | console.anthropic.com → **API keys** | Lets the server call Claude to build a plan from the quiz answers. Server-side only — never prefix it with `NEXT_PUBLIC_`. |
| `DATABASE_URL` | Neon console → your project → **Connection string** | The Postgres connection. Use the **pooled** string and keep `?sslmode=require` on the end. |

### Getting the Clerk keys

1. Sign up at <https://dashboard.clerk.com> and create an application.
2. Turn on whichever sign-in methods you want (email code is the least friction
   on a phone).
3. Copy the publishable and secret keys from **API keys**.

### Getting the Anthropic key

1. Sign in at <https://console.anthropic.com> and open **API keys**.
2. Create a key and paste it into `.env.local` as `ANTHROPIC_API_KEY`.

It is read only in `src/app/api/plan/route.ts`, which runs on the server. The
browser never sees it.

### Getting the Neon URL

1. Sign up at <https://console.neon.tech> and create a project.
2. On the project dashboard, copy the connection string. Pick the **Pooled
   connection** variant — serverless functions open and close connections
   constantly, and the pooler is what keeps that from exhausting Postgres.

---

## 3. Create the database tables

```powershell
npm run db:migrate
```

`npm run <name>` runs one of the scripts defined in `package.json`. This one
calls `drizzle-kit migrate`, which applies the SQL in `drizzle/0000_init.sql`
to the database in `DATABASE_URL` — creating the `habits`, `habit_logs` and
`day_logs` tables plus the `category` enum.

Two related commands you'll want later:

```powershell
npm run db:generate   # after editing src/db/schema.ts, writes a new migration file
npm run db:studio     # opens a browser UI to browse and edit your rows
```

`db:generate` diffs your TypeScript schema against the existing migrations and
writes the SQL for the difference. `db:studio` starts Drizzle Studio, a local
table browser — handy for checking that a tick actually landed.

---

## 4. Run it locally

```powershell
npm run dev
```

This starts the Next.js development server with hot reloading, usually on
<http://localhost:3000>. Leave it running; it rebuilds as you edit. Press
`Ctrl+C` in the terminal to stop it.

To check the production build before you deploy:

```powershell
npm run build
```

`next build` compiles and type-checks everything the way Vercel will. If this
passes, the deploy will too. `npm run typecheck` runs just the TypeScript
check if you want something faster.

### Regenerating the icons

```powershell
npm run icons
```

Draws the app icons from scratch — an ensō, the hand-brushed Zen circle, in
moss on washi with a maple dot in the opening — and writes every size:
`public/favicon.ico` (32 and 48), `src/app/icon.png`,
`public/apple-touch-icon.png` (180, full bleed), and the PWA 192, 512 and
maskable 512 under `public/icons/`. They're already committed — only re-run
this if you change the artwork in `scripts/gen-icons.mjs`.

The brush is a distance field in polar coordinates: the radius wobbles, the
stroke swells through the sweep and tapers where the brush lands and lifts.
`RADIUS`, `HALF_WIDTH_MAX`, `GAP_DEGREES` and the dot constants at the top of
the script are the dials worth touching.

---

## 5. Deploy to Vercel

### First, put the code on GitHub

```powershell
git add -A
git commit -m "Steady phase 1"
```

`git add -A` stages every change; `git commit` saves them as a snapshot with a
message. Then create an empty repo on GitHub and push:

```powershell
git remote add origin https://github.com/<you>/steady.git
git push -u origin main
```

`git remote add` tells your local repo where the GitHub copy lives.
`git push -u origin main` uploads the `main` branch and remembers the pairing,
so future pushes are just `git push`.

### Then connect Vercel

1. Go to <https://vercel.com/new> and import the GitHub repo. Vercel detects
   Next.js on its own — leave the build settings alone.
2. Before the first deploy, open **Environment Variables** and add every row
   from the table in section 2. Add each one to **Production**, **Preview** and
   **Development**.
3. Click **Deploy**. You'll get a `https://<project>.vercel.app` URL.
4. Back in the Clerk dashboard, add that domain to your Clerk app's allowed
   origins (**Domains**, or create a production instance and swap in its
   `pk_live_` / `sk_live_` keys).
5. Every `git push` to `main` now redeploys automatically.

Prefer the CLI? `npm i -g vercel` then:

```powershell
vercel          # links the folder to a Vercel project and makes a preview deploy
vercel --prod   # promotes it to the production URL
```

### Install it on your iPhone

Open the deployed URL in **Safari** (not Chrome — only Safari can install to the
home screen on iOS), tap the Share button, then **Add to Home Screen**. It
launches full-screen with no browser chrome, using the moss theme colour.

iOS only offers this over HTTPS, so install from the Vercel URL rather than
`localhost`.

---

## The onboarding quiz

Nobody is asked to invent habits from a blank screen. A signed-in user without
a completed onboarding row is redirected to `/onboarding`, which asks twenty
questions — one per screen, grouped into Start, Rest, Move, Fuel, People, Play
and Finish.

- Single-choice and scale questions advance on tap; multi-choice shows a
  Continue button.
- Every answer is written to `onboarding.answers` (a jsonb blob) the moment
  it's given, merged in with `answers || '{"q7": ...}'::jsonb`. Close the tab
  mid-quiz and you resume on the first unanswered question.
- After question 20 the client calls `POST /api/plan`. That route reads the
  answers **from the database** rather than trusting the request body, and
  asks Claude for a starter plan.
- The reply must match a zod schema (`src/lib/plan.ts`), enforced server-side
  via structured outputs. Rules the JSON schema can't express — exactly 5/7/9
  habits depending on how much change they asked for, 1–2 per category — are
  checked in code, and a failure gets one corrective retry before the user
  sees a friendly error with a Retry button.
- The plan review screen lets them drop any habit, regenerate, or accept.
  Accepting creates the habits and stamps `completed_at`.

**Retaking** (button at the bottom of the Habits screen) clears the answers
and reopens the quiz. It never deletes habits — an accepted plan is added
alongside whatever is already there.

The model is `claude-sonnet-5-5`, set as `PLAN_MODEL` in
`src/lib/plan-generation.ts`.

## How the numbers work

**Dates are local, always.** Every log is stored as a plain `YYYY-MM-DD` string
in *your* timezone, never a UTC timestamp — so a tick at 11pm belongs to that
day, not tomorrow. The browser writes your IANA timezone to a `steady_tz`
cookie on first load and the server reads it from there.

**Weekly score** = `sum(min(done, target)) / sum(targets)` across your active
habits, for the Monday–Sunday week containing the day you're looking at.
Overshooting a target doesn't inflate the score; a 3×/week habit done five
times still contributes 3.

**Day streak** = the run of consecutive days with at least one habit logged,
ending on the day shown. The underlying count ends *yesterday* and today adds
one when you tick something — so an untouched morning still shows the streak
you've built rather than dropping to zero.

**Past weeks on the Progress chart** include a habit if it existed by the end of
that week and is either still active or was actually ticked then. Archiving a
habit doesn't rewrite your history.

---

## Project layout

```
src/
  actions/      server actions — the only things that write to the database
  app/
    (app)/      the three signed-in screens, sharing the bottom nav
      today/      habits/      progress/
    onboarding/ the twenty-question quiz and the plan review screen
    api/plan/   the Claude call — server-only, reads answers from the DB
    sign-in/    sign-up/
    globals.css every colour, radius and font token lives here
    manifest.ts the PWA manifest, served at /manifest.webmanifest
  components/   shared UI
  db/           Drizzle schema and the lazy Neon connection
  lib/          dates, scoring, queries, questions, plan schema, session
drizzle/        generated SQL migrations
public/sw.js    service worker (static assets only — never caches your pages)
scripts/        icon generator
```

## Changing the look

Every colour is a CSS variable at the top of `src/app/globals.css`, defined
once for light and once for dark, then mapped into the Tailwind theme. Change
a hex there and it propagates everywhere — `bg-moss`, `text-maple`,
`border-line` and the rest all read from those variables.

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `--bg` | `#F6F1E7` | `#1E1D1A` | page background (washi paper) |
| `--surface` | `#FBF8F2` | `#26241F` | cards and rows |
| `--line` | `#E4DCCB` | `#3A372F` | every 1px border |
| `--ink` | `#2B2A26` | `#EDE6D8` | text (sumi) |
| `--muted` | `#7A7365` | `#A39C8C` | secondary text (stone) |
| `--moss` | `#55663F` | `#8A9A6E` | header, buttons, active nav, progress bars |
| `--maple` | `#B5542F` | `#D07A5C` | completed ticks, this week's bar |
| `--ginkgo` | `#C9A04A` | `#D9B565` | weekly target reached |
| `--koi` | `#5B7480` | `#8BA3AE` | energy |

Radii are `--radius-card` (16px) and `--radius-field` (14px), exposed as
`rounded-card` and `rounded-field`. Headings and big numbers use the
`display` utility (Shippori Mincho 600); everything else is Zen Kaku Gothic
New.

## Notes on phase 1

- The service worker caches icons and the manifest only. Habit pages are
  per-user, so they always hit the network and are never written to a cache
  another person on the same device could read. Offline, you get a plain
  notice; the app is not offline-capable yet.
- Archiving keeps all past logs. There is no delete.
- Habits sort by category then creation order. There's no drag-to-reorder
  (`sort_order` exists in the schema and is ready for it).
- Dark mode follows the system setting. Clerk's own sign-in card renders in
  light mode — theming it needs the `@clerk/themes` package.
