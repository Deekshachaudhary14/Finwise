import { useEffect, useState } from 'react'
import { formatRupees, toIsoDate } from '../lib/format'
import { supabase } from '../lib/supabase'

type DiaryEntry = {
  id: string
  date: string
  label: string
  amount: number
  kind: 'Income' | 'Expense' | 'Shopping'
}

/** Date-by-date record of income, expenses and shopping for one month. */
export function DiaryPage() {
  const [month, setMonth] = useState(toIsoDate(new Date()).slice(0, 7))
  const [entries, setEntries] = useState<DiaryEntry[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const [year, monthNumber] = month.split('-').map(Number)
    const from = `${month}-01`
    const to = toIsoDate(new Date(year, monthNumber, 1))
    Promise.all([
      supabase.from('income').select('*').gte('transaction_date', from).lt('transaction_date', to),
      supabase
        .from('expenses')
        .select('*')
        .gte('transaction_date', from)
        .lt('transaction_date', to),
      supabase
        .from('shopping_records')
        .select('*')
        .gte('purchase_date', from)
        .lt('purchase_date', to),
    ]).then(([inc, exp, shop]) => {
      const failure = inc.error ?? exp.error ?? shop.error
      if (failure) return setError(failure.message)
      setError('')
      setEntries([
        ...(inc.data ?? []).map((r) => ({
          id: r.income_id,
          date: r.transaction_date,
          label: r.income_source,
          amount: Number(r.amount),
          kind: 'Income' as const,
        })),
        ...(exp.data ?? []).map((r) => ({
          id: r.expense_id,
          date: r.transaction_date,
          label: r.category,
          amount: Number(r.amount),
          kind: 'Expense' as const,
        })),
        ...(shop.data ?? []).map((r) => ({
          id: r.shop_id,
          date: r.purchase_date,
          label: r.product_name,
          amount: Number(r.amount),
          kind: 'Shopping' as const,
        })),
      ])
    })
  }, [month])

  const days = [...new Set((entries ?? []).map((e) => e.date))].sort().reverse()

  return (
    <section className="wrap">
      <h2>Daily diary</h2>
      <input
        type="month"
        value={month}
        onChange={(e) => e.target.value && setMonth(e.target.value)}
        aria-label="Month"
      />
      {error && <p role="alert">{error}</p>}
      {entries === null && !error && <p>Loading…</p>}
      {entries?.length === 0 && <p>Nothing recorded in this month.</p>}
      {days.map((day) => {
        const items = (entries ?? []).filter((e) => e.date === day)
        const net = items.reduce((sum, e) => sum + (e.kind === 'Income' ? e.amount : -e.amount), 0)
        return (
          <div key={day}>
            <h3>
              {new Date(day + 'T00:00').toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}{' '}
              <small>Net {formatRupees(net)}</small>
            </h3>
            <ul className="list">
              {items.map((e) => (
                <li key={e.id}>
                  <span>
                    {e.label}
                    <small>{e.kind}</small>
                  </span>
                  <span className="amt">
                    {e.kind === 'Income' ? '+' : '−'}
                    {formatRupees(e.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}
