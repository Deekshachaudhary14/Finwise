-- FinWise migration 002: accounts, shopping, bills and loans.
-- Run once in the Supabase SQL Editor, after schema.sql.

create table accounts (
  account_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  account_name text not null,
  account_type text not null check (account_type in ('bank', 'savings', 'cash wallet')),
  opening_balance numeric(14,2) not null default 0
);

-- Income and expenses can optionally belong to an account.
alter table income add column account_id uuid references accounts on delete set null;
alter table expenses add column account_id uuid references accounts on delete set null;

create table shopping_records (
  shop_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  product_name text not null,
  category text,
  amount numeric(14,2) not null check (amount > 0),
  purchase_date date not null,
  store text,
  payment_method text,
  receipt_note text,
  refund_status text not null default 'none' check (refund_status in ('none', 'requested', 'refunded'))
);

create table bills (
  bill_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  bill_name text not null,
  kind text not null default 'Bill' check (kind in ('Bill', 'Subscription')),
  amount numeric(14,2) not null check (amount > 0),
  frequency text not null check (frequency in ('weekly', 'monthly', 'quarterly', 'yearly')),
  due_date date not null,
  status text not null default 'unpaid' check (status in ('unpaid', 'paid'))
);

create table loans (
  loan_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  lender text not null,
  principal numeric(14,2) not null check (principal > 0),
  outstanding numeric(14,2) not null check (outstanding >= 0),
  interest_rate numeric(5,2) default 0,
  emi_amount numeric(14,2) default 0,
  next_due_date date
);

-- Row Level Security and Realtime for the new tables.
do $$
declare t text;
begin
  foreach t in array array['accounts', 'shopping_records', 'bills', 'loans'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy own_rows on %I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('alter publication supabase_realtime add table %I', t);
  end loop;
end $$;
