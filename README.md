# FinWise (phase 1)
1. Create a Supabase project. Run `supabase/schema.sql` in the SQL Editor.
2. Authentication > URL Configuration: set Site URL to http://localhost:5173. Keep "Confirm email" on.
3. `cp .env.example .env`, then add the Project URL and anon (publishable) key. Never put the service_role or Claude key here.
4. `npm install && npm run dev`

Vercel: framework Vite, same two variables; add the deployed URL in Supabase.

Test isolation: create two accounts and confirm neither sees the other's entries.

## Still to build
Onboarding and profile (incl. change password, delete account), liabilities table, income editing, expense edit/search/CSV, budgets, goals, investments and calculators, remaining charts and date filters, notifications, Claude assistant (Edge Function, ANTHROPIC_API_KEY as a Supabase secret, rate limited), tests.
