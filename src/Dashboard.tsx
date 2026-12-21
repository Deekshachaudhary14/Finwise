import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase } from './supabase'

type Expense = { expense_id: string; category: string; amount: number; transaction_date: string }
type Summary = { income: number; expenses: number; categories: { category: string; total: number }[] }
const COLORS = ['#0f766e', '#d97706', '#4f46e5', '#be123c', '#0284c7', '#65a30d']
const CATEGORIES = ['Food', 'Housing', 'Transport', 'Bills', 'Shopping', 'Health', 'EMI', 'Other']
const inr = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n)
const today = () => new Date().toLocaleDateString('en-CA')

export default function Dashboard() {
  const [summary, setSummary] = useState<Summary>({ income: 0, expenses: 0, categories: [] })
  const [rows, setRows] = useState<Expense[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [s, r] = await Promise.all([
      supabase.rpc('month_summary', { start_date: today().slice(0, 8) + '01' }),
      supabase.from('expenses').select('*').order('transaction_date', { ascending: false }).limit(20),
    ])
    const err = s.error ?? r.error
    if (err) return setError(err.message)
    setSummary(s.data); setRows(r.data ?? [])
  }, [])

  useEffect(() => {
    load()
    const channel = supabase.channel('money')
    for (const table of ['income', 'expenses'])
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => load())
    channel.subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [load])

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError('')
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>
    const amount = Number(f.amount)
    if (f.kind === 'income') {
      const { error } = await supabase.from('income').insert({ income_source: f.source || 'Salary', amount, transaction_date: f.date })
      if (error) return setError(error.message)
    } else {
      const temp = { expense_id: crypto.randomUUID(), category: f.category, amount, transaction_date: f.date }
      setRows(x => [temp, ...x])
      const { error } = await supabase.from('expenses').insert(temp)
      if (error) { setRows(x => x.filter(r => r.expense_id !== temp.expense_id)); return setError(error.message) }
    }
    form.reset(); load()
  }

  async function remove(row: Expense) {
    setRows(x => x.filter(r => r !== row))
    const { error } = await supabase.from('expenses').delete().eq('expense_id', row.expense_id)
    if (error) setError(error.message)
    load()
  }

  const saved = summary.income - summary.expenses
  const flow = [{ name: 'Income', value: summary.income }, { name: 'Expenses', value: summary.expenses }]
  return (
    <main className="mx-auto max-w-4xl space-y-8 p-4">
      <header className="flex justify-between">
        <h1 className="text-2xl font-semibold">This month</h1>
        <button onClick={() => supabase.auth.signOut()}>Log out</button>
      </header>
      <section>
        <p className="text-5xl font-semibold tabular-nums">{inr(saved)}</p>
        <p>left from {inr(summary.income)} income after {inr(summary.expenses)} spent. Savings rate: {summary.income ? (saved / summary.income * 100).toFixed(1) + '%' : 'add income to see it'}</p>
      </section>
      <form onSubmit={add} className="grid gap-2 sm:grid-cols-3">
        <select name="kind" aria-label="Type"><option value="expense">Expense</option><option value="income">Income</option></select>
        <select name="category" aria-label="Expense category">{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
        <input name="source" placeholder="Income source (income only)" />
        <input name="amount" type="number" min="0.01" step="0.01" placeholder="Amount" required />
        <input name="date" type="date" defaultValue={today()} required />
        <button>Add entry</button>
      </form>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      <section className="grid gap-4 md:grid-cols-2">
        <ResponsiveContainer height={260}>
          <PieChart><Pie data={summary.categories} dataKey="total" nameKey="category" innerRadius={60}>
            {summary.categories.map((c, i) => <Cell key={c.category} fill={COLORS[i % COLORS.length]} />)}
          </Pie><Tooltip formatter={v => inr(Number(v))} /></PieChart>
        </ResponsiveContainer>
        <ResponsiveContainer height={260}>
          <BarChart data={flow}><XAxis dataKey="name" /><YAxis /><Tooltip formatter={v => inr(Number(v))} /><Bar dataKey="value" fill="#0f766e" /></BarChart>
        </ResponsiveContainer>
      </section>
      <ul className="divide-y divide-slate-300 dark:divide-slate-700">
        {rows.length === 0 && <li>No expenses yet. Add your first one above.</li>}
        {rows.map(r => <li key={r.expense_id} className="flex justify-between gap-2 py-2">
          <span>{r.transaction_date} {r.category}</span>
          <span>{inr(r.amount)} <button aria-label={`Delete ${r.category} expense`} onClick={() => remove(r)}>Delete</button></span>
        </li>)}
      </ul>
    </main>
  )
}
