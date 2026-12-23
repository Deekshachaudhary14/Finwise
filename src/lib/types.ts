/** Row shapes for the Supabase tables the app reads (see supabase/schema.sql). */
export type Expense = {
  expense_id: string
  category: string
  amount: number
  transaction_date: string
}
export type Income = {
  income_id: string
  income_source: string
  amount: number
  transaction_date: string
}
export type Budget = { budget_id: string; category: string; monthly_limit: number }
export type Goal = {
  goal_id: string
  goal_name: string
  target_amount: number
  current_amount: number
  target_date: string
}
export type Account = {
  account_id: string
  account_name: string
  account_type: string
  opening_balance: number
}
