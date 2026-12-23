import { useEffect, useState, type FormEvent } from 'react'
import { EXPENSE_CATEGORIES } from '../lib/constants'
import { formatRupees } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Budget, Expense } from '../lib/types'

export function BudgetsAndRecords() {
  const [rows, setRows] = useState<Expense[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const today = new Date().toLocaleDateString('en-CA')
  const month = +today.slice(5, 7),
    year = +today.slice(0, 4)

  async function load() {
    const [e, b] = await Promise.all([
      supabase.from('expenses').select('*').order('transaction_date', { ascending: false }),
      supabase.from('budgets').select('*').eq('month', month).eq('year', year),
    ])
    const err = e.error ?? b.error
    if (err) return setError(err.message)
    setRows(e.data ?? [])
    setBudgets(b.data ?? [])
  }
  useEffect(() => {
    load()
    const channel = supabase.channel('budgets')
    for (const table of ['expenses', 'budgets'])
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => load())
    channel.subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const { error } = await supabase
      .from('budgets')
      .upsert(
        { category: String(f.get('category')), monthly_limit: Number(f.get('limit')), month, year },
        { onConflict: 'user_id,category,month,year' },
      )
    setError(error?.message ?? '')
    load()
  }

  const shown = rows.filter((r) =>
    `${r.category} ${r.transaction_date}`.toLowerCase().includes(search.toLowerCase()),
  )
  function download() {
    const csv = [
      'date,category,amount',
      ...shown.map((r) => `${r.transaction_date},${r.category},${r.amount}`),
    ].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'finwise-expenses.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <>
      <section id="budgets" className="wrap">
        <h2>Monthly budgets</h2>
        <form onSubmit={save} className="card grid-cards">
          <select name="category" aria-label="Category">
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input name="limit" type="number" min="1" placeholder="Monthly limit (₹)" required />
          <button>Save budget</button>
        </form>
        <div className="grid-cards">
          {budgets.map((b) => {
            const spent = rows
              .filter(
                (r) =>
                  r.category === b.category && r.transaction_date.startsWith(today.slice(0, 7)),
              )
              .reduce((s, r) => s + Number(r.amount), 0)
            const used = spent / b.monthly_limit
            return (
              <article key={b.budget_id} className="card">
                <h3>{b.category}</h3>
                <p>
                  {formatRupees(spent)} of {formatRupees(b.monthly_limit)}
                </p>
                <progress value={Math.min(used, 1)} />
                <p>
                  {used > 1
                    ? `Over by ${formatRupees(spent - b.monthly_limit)}`
                    : used > 0.8
                      ? 'Close to the limit'
                      : 'On track'}
                </p>
              </article>
            )
          })}
        </div>
      </section>
      <section id="records" className="wrap">
        <h2>Search and export</h2>
        <input
          placeholder="Search by category or date"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {error && <p role="alert">{error}</p>}
        <ul className="card">
          {shown.slice(0, 15).map((r) => (
            <li key={r.expense_id} className="row">
              <span>
                {r.transaction_date} · {r.category}
              </span>
              <b>{formatRupees(r.amount)}</b>
            </li>
          ))}
          {!shown.length && <li>No matching expenses.</li>}
        </ul>
        <button onClick={download} disabled={!shown.length}>
          Download CSV ({shown.length})
        </button>
      </section>
    </>
  )
}
