# FinWise

A personal finance web app: record income and expenses, track budgets, plan trips and goals, and estimate investment growth. Each user sees only their own data.

**Stack:** React 18, TypeScript, Vite, Tailwind CSS 4, Recharts, Supabase (PostgreSQL, Auth, Realtime). There is no separate backend yet: Supabase is the backend, and Row Level Security keeps users' data apart.

## Setup

1. Create a [Supabase](https://supabase.com) project and run `supabase/schema.sql`, then `supabase/migration-002.sql`, once each in its SQL Editor.
2. In Supabase, open Authentication > URL Configuration. Set Site URL to your app address and add `http://localhost:5173` as a Redirect URL.
3. Copy `.env.example` to `.env` and fill in your Project URL and publishable (anon) key. Never use the service_role key in this app.
4. Install and run:

```
npm install
npm run dev
```

## Scripts

| Command                | What it does                            |
| ---------------------- | --------------------------------------- |
| `npm run dev`          | Start the dev server (localhost:5173)   |
| `npm run build`        | Type-check, then build to `dist/`       |
| `npm run typecheck`    | TypeScript check, including unused code |
| `npm run format`       | Format all files with Prettier          |
| `npm run format:check` | Check formatting without changing files |

## Environment variables

| Name                     | Purpose                   |
| ------------------------ | ------------------------- |
| `VITE_SUPABASE_URL`      | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Publishable (anon) key    |

## Project structure

```
src/
  main.tsx            App entry point
  App.tsx             Auth state, page routing by section, logged-out landing page
  index.css           All styles (theme variables at the top)
  lib/                supabase client, formatting helpers, shared types and constants
  components/         Reusable pieces: AppShell, AuthForm, NumberField, ChartTooltip, ProgressMeter
  features/           Dashboard, BudgetsAndRecords, IncomePlanner, InvestmentPlanner, TripsAndGoals
  pages/Landing.tsx   Home, Features and About sections
supabase/schema.sql   Tables, Row Level Security, signup trigger, month_summary function
vercel.json           Vercel build settings
```

## Deployment

Import the repository into Vercel (framework: Vite) and set the two environment variables. Then set your Vercel address as the Site URL in Supabase.

## Modules

Dashboard, daily diary, net worth, accounts, shopping tracker, bills and subscriptions, budgets and records, savings goals, income planner, loans and EMIs, investments and an SIP calculator. Investment values are recorded by you, not live market data.

## Not built yet

Onboarding, a full transactions page with categories management, spending heatmap, quarterly and yearly reports, PDF and Excel export, notifications and the AI assistant (planned as a FastAPI service).
