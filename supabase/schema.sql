-- FinWise database schema (Supabase / PostgreSQL). Run once in the SQL Editor.

create table users_profiles (
  user_id uuid primary key references auth.users on delete cascade,
  full_name text,
  email text,
  age int check(age between 13 and 120),
  currency text not null default 'INR',
  employment_type text,
  monthly_salary numeric(14,2) default 0 check(monthly_salary>=0),
  risk_tolerance text,
  created_at timestamptz default now()
);

create table income (
  income_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  income_source text not null,
  amount numeric(14,2) not null check(amount>0),
  transaction_date date not null default current_date,
  description text,
  created_at timestamptz default now()
);

create table expenses (
  expense_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category text not null,
  amount numeric(14,2) not null check(amount>0),
  transaction_date date not null default current_date,
  payment_method text,
  description text,
  created_at timestamptz default now()
);

create table budgets (
  budget_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category text not null,
  monthly_limit numeric(14,2) not null check(monthly_limit>0),
  month int not null check(month between 1 and 12),
  year int not null,
  unique(user_id,category,month,year)
);

create table investments (
  investment_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  investment_type text not null,
  invested_amount numeric(14,2) not null check(invested_amount>=0),
  current_value numeric(14,2) not null check(current_value>=0),
  investment_date date not null,
  expected_return numeric(5,2)
);

create table financial_goals (
  goal_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  goal_name text not null,
  target_amount numeric(14,2) not null check(target_amount>0),
  current_amount numeric(14,2) not null default 0,
  target_date date,
  monthly_contribution numeric(14,2) default 0,
  goal_status text not null default 'active'
);

create table recurring_transactions (
  recurring_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category text not null,
  amount numeric(14,2) not null check(amount>0),
  frequency text not null check(frequency in('weekly','monthly','quarterly','yearly')),
  next_payment_date date not null
);

create table financial_snapshots (
  snapshot_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  snapshot_date date not null,
  total_income numeric(14,2),
  total_expenses numeric(14,2),
  total_savings numeric(14,2),
  total_investments numeric(14,2),
  net_worth numeric(14,2),
  unique(user_id,snapshot_date)
);

create table notifications (
  notification_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  notification_type text not null,
  message text not null,
  created_at timestamptz default now(),
  is_read boolean not null default false
);

-- Indexes for the date-range queries used by the dashboard
create index on income(user_id,transaction_date);
create index on expenses(user_id,transaction_date);

-- Row Level Security: users can only read and write their own rows.
-- Also publishes each table to Supabase Realtime.
do $$ declare t text; begin
 foreach t in array array['users_profiles','income','expenses','budgets','investments','financial_goals','recurring_transactions','financial_snapshots','notifications'] loop
  execute format('alter table %I enable row level security',t);
  execute format('create policy own_rows on %I for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid())',t);
  execute format('alter publication supabase_realtime add table %I',t);
 end loop; end $$;

-- Creates a profile row automatically when someone signs up.
create function new_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.users_profiles(user_id,email,full_name) values(new.id,new.email,new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_profile();

-- Income, expenses and category totals for the month starting at start_date.
create function month_summary(start_date date) returns json language sql stable security invoker as $$
 with i as (select coalesce(sum(amount),0) t from income where transaction_date>=start_date and transaction_date<start_date+interval '1 month'),
 e as (select category,sum(amount) total from expenses where transaction_date>=start_date and transaction_date<start_date+interval '1 month' group by category)
 select json_build_object('income',(select t from i),'expenses',(select coalesce(sum(total),0) from e),'categories',(select coalesce(json_agg(e order by total desc),'[]') from e)) $$;
