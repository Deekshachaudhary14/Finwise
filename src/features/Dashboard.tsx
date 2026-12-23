import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts'
import { ChartTooltip } from '../components/ChartTooltip'
import { ProgressMeter } from '../components/ProgressMeter'
import { EXPENSE_CATEGORIES } from '../lib/constants'
import { formatRupees, sumAmounts, toIsoDate } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Budget, Expense, Goal, Income } from '../lib/types'

/** Month-on-month change label, e.g. "+12% vs last month". */
function change(now: number, before: number) {
  if (!before) return 'No data last month'
  const p = Math.round(((now - before) / before) * 100)
  return `${p >= 0 ? '+' : ''}${p}% vs last month`
}

/** The goal columns the dashboard needs. */
type GoalProgress = Pick<Goal, 'goal_id' | 'goal_name' | 'target_amount' | 'current_amount'>

export function Dashboard() {
  const [income, setIncome] = useState<Income[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [goals, setGoals] = useState<GoalProgress[]>([])
  const [range, setRange] = useState(6)
  const [q, setQ] = useState('')
  const [error, setError] = useState('')
  const now = new Date()
  const thisMonth = toIsoDate(now).slice(0, 7)

  const load = useCallback(async () => {
    const from = toIsoDate(new Date(now.getFullYear(), now.getMonth() - 11, 1))
    const [i, e, b, g] = await Promise.all([
      supabase.from('income').select('*').gte('transaction_date', from),
      supabase.from('expenses').select('*').gte('transaction_date', from),
      supabase
        .from('budgets')
        .select('*')
        .eq('month', now.getMonth() + 1)
        .eq('year', now.getFullYear()),
      supabase.from('financial_goals').select('goal_id,goal_name,target_amount,current_amount'),
    ])
    const err = i.error ?? e.error ?? b.error ?? g.error
    if (err) return setError(err.message)
    setIncome(i.data ?? [])
    setExpenses(e.data ?? [])
    setBudgets(b.data ?? [])
    setGoals(g.data ?? [])
  }, [])

  useEffect(() => {
    load()
    const channel = supabase.channel('home')
    for (const table of ['income', 'expenses', 'budgets', 'financial_goals'])
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => load())
    channel.subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [load])

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>
    const amount = Number(f.amount)
    if (f.kind === 'income') {
      const { error } = await supabase
        .from('income')
        .insert({ income_source: f.source || 'Salary', amount, transaction_date: f.date })
      if (error) return setError(error.message)
    } else {
      const temp = {
        expense_id: crypto.randomUUID(),
        category: f.category,
        amount,
        transaction_date: f.date,
      }
      setExpenses((x) => [temp, ...x])
      const { error } = await supabase.from('expenses').insert(temp)
      if (error) {
        setExpenses((x) => x.filter((r) => r.expense_id !== temp.expense_id))
        return setError(error.message)
      }
    }
    form.reset()
    load()
  }

  async function remove(row: Expense) {
    setExpenses((x) => x.filter((r) => r !== row))
    const { error } = await supabase.from('expenses').delete().eq('expense_id', row.expense_id)
    if (error) setError(error.message)
    load()
  }

  // One entry per month for the last 12 months. `Balance` is a running total of
  // income minus expenses since the start of that window.
  const keys = Array.from({ length: 12 }, (_, i) =>
    toIsoDate(new Date(now.getFullYear(), now.getMonth() - 11 + i, 1)).slice(0, 7),
  )
  let running = 0
  const all = keys.map((k) => {
    const inc = sumAmounts(income.filter((r) => r.transaction_date.startsWith(k)))
    const exp = sumAmounts(expenses.filter((r) => r.transaction_date.startsWith(k)))
    running += inc - exp
    return {
      key: k,
      Month: new Date(k + '-15').toLocaleString('en-IN', { month: 'short' }),
      Income: inc,
      Expenses: exp,
      Balance: running,
    }
  })
  // The selected period (3, 6 or 12 months) is the tail of the 12-month data.
  const series = all.slice(12 - range)
  // `cur` is the current month, `prev` the month before it.
  const cur = all[11]
  const prev = all[10]
  const saved = cur.Income - cur.Expenses
  const spentBy = (c: string) =>
    sumAmounts(expenses.filter((r) => r.category === c && r.transaction_date.startsWith(thisMonth)))
  const top = EXPENSE_CATEGORIES.map((c) => ({ c, v: spentBy(c) }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v)
    .slice(0, 4)
  const recent = [
    ...income.map((r) => ({
      id: r.income_id,
      date: r.transaction_date,
      label: r.income_source,
      amount: Number(r.amount),
      plus: true,
      exp: undefined as Expense | undefined,
    })),
    ...expenses.map((r) => ({
      id: r.expense_id,
      date: r.transaction_date,
      label: r.category,
      amount: Number(r.amount),
      plus: false,
      exp: r,
    })),
  ]
    .filter((r) => `${r.label} ${r.date}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8)
  const empty = !income.length && !expenses.length
  const PIE = ['#425B73', '#789BBE', '#A9C8E5', '#C6DCF0', '#DCEAF5']
  const cats = EXPENSE_CATEGORIES.map((c) => ({ name: c, value: spentBy(c) }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value)
  const ICONS = [
    'M3 17l6-6 4 4 8-8M15 7h6v6',
    'M3 8h18v11H3zM3 8l3-4h12M16 13.5h2',
    'M12 3v9h9a9 9 0 1 1-9-9z',
    'M6 20V10M12 20V4M18 20v-7',
  ]
  const cards = [
    ['Income this month', formatRupees(cur.Income), change(cur.Income, prev.Income)],
    ['Spent this month', formatRupees(cur.Expenses), change(cur.Expenses, prev.Expenses)],
    [
      'Saved this month',
      formatRupees(saved),
      cur.Income
        ? `${Math.round((saved / cur.Income) * 100)}% savings rate`
        : 'Add income to see the rate',
    ],
    ['Net balance', formatRupees(all[11].Balance), 'Income minus expenses, 12 months'],
  ]
  const axis = {
    tickLine: false,
    axisLine: false,
    tick: { fill: '#789BBE', fontSize: 12 },
  } as const
  const margin = { top: 10, right: 4, left: 4, bottom: 0 }

  return (
    <div className="dash">
      <header className="wrap top">
        <input
          className="search"
          type="search"
          placeholder="Search transactions"
          aria-label="Search transactions"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </header>
      <section className="wrap">
        <div className="between">
          <div>
            <p className="eyebrow">
              {now.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
            </p>
            <h1 className="h-dash">My Dashboard</h1>
          </div>
          <div className="between">
            <div className="seg" role="group" aria-label="Time period">
              {[3, 6, 12].map((n) => (
                <button key={n} aria-pressed={range === n} onClick={() => setRange(n)}>
                  {n}M
                </button>
              ))}
            </div>
            <a href="#add" className="pill">
              Add entry
            </a>
          </div>
        </div>
        {empty && <p>Nothing recorded yet. Add your first entry below to see your charts.</p>}
        <div className="charts">
          <div className="cardx">
            <h3>Balance growth</h3>
            <ResponsiveContainer height={240}>
              <AreaChart data={series} margin={margin}>
                <defs>
                  <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#A9C8E5" stopOpacity=".7" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#E9EEF3" />
                <XAxis dataKey="Month" {...axis} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="Balance"
                  stroke="#789BBE"
                  strokeWidth={3}
                  fill="url(#gb)"
                  dot={false}
                  activeDot={{ r: 6, fill: '#fff', stroke: '#789BBE', strokeWidth: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="cardx">
            <h3>Income and expenses</h3>
            <ResponsiveContainer height={240}>
              <BarChart data={series} barGap={4} margin={margin}>
                <defs>
                  <linearGradient id="gi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#C6DCF0" />
                    <stop offset="1" stopColor="#8FB0D6" />
                  </linearGradient>
                  <linearGradient id="ge" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#789BBE" />
                    <stop offset="1" stopColor="#425B73" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#E9EEF3" />
                <XAxis dataKey="Month" {...axis} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#DCEAF5', opacity: 0.5 }} />
                <Bar dataKey="Income" fill="url(#gi)" radius={[8, 8, 8, 8]} maxBarSize={16} />
                <Bar dataKey="Expenses" fill="url(#ge)" radius={[8, 8, 8, 8]} maxBarSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="cardx">
            <h3>Spending by category</h3>
            {cats.length ? (
              <>
                <ResponsiveContainer height={170}>
                  <PieChart>
                    <Tooltip content={<ChartTooltip />} />
                    <Pie
                      data={cats}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={38}
                      outerRadius={78}
                      stroke="#fff"
                      strokeWidth={3}
                    >
                      {cats.map((c, i) => (
                        <Cell key={c.name} fill={PIE[i % PIE.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <p className="legend wrapl">
                  {cats.slice(0, 4).map((c, i) => (
                    <span key={c.name}>
                      <i style={{ background: PIE[i] }} />
                      {c.name}
                    </span>
                  ))}
                </p>
              </>
            ) : (
              <p>No spending this month yet.</p>
            )}
          </div>
        </div>
        <div className="stat-row">
          {cards.map(([label, value, note], i) => (
            <div key={label} className="cardx stat-card">
              <span className={`ico ico${i}`}>
                <svg
                  viewBox="0 0 24 24"
                  width="22"
                  height="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={ICONS[i]} />
                </svg>
              </span>
              <p className="big">{value}</p>
              <p>{label}</p>
              <small>{note}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap two">
        <div>
          <h2>Recent activity</h2>
          <ul className="list">
            {!recent.length && <li>{q ? 'No matches.' : 'No transactions yet.'}</li>}
            {recent.map((r) => (
              <li key={r.id}>
                <span>
                  <b>{r.label}</b>
                  <small>{r.date}</small>
                </span>
                <span className="amt">
                  {r.plus ? '+' : '−'}
                  {formatRupees(r.amount)}
                  {r.exp && (
                    <button
                      className="link"
                      aria-label={`Delete ${r.label}`}
                      onClick={() => remove(r.exp!)}
                    >
                      Delete
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Budgets and savings</h2>
          {budgets.map((b) => (
            <ProgressMeter
              key={b.budget_id}
              name={b.category}
              value={spentBy(b.category)}
              max={b.monthly_limit}
            />
          ))}
          {!budgets.length &&
            top.map((t) => (
              <ProgressMeter key={t.c} name={t.c} value={t.v} max={cur.Expenses} plain />
            ))}
          {goals.slice(0, 3).map((g) => (
            <ProgressMeter
              key={g.goal_id}
              name={g.goal_name}
              value={Number(g.current_amount)}
              max={Number(g.target_amount)}
              plain
            />
          ))}
          {!budgets.length && !top.length && !goals.length && (
            <p>Set a budget or add a goal to track progress here.</p>
          )}
        </div>
      </section>

      <section className="wrap" id="add">
        <h2>Add an entry</h2>
        <form onSubmit={add} className="grid-cards">
          <select name="kind" aria-label="Type">
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <select name="category" aria-label="Expense category">
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input name="source" placeholder="Income source (income only)" />
          <input name="amount" type="number" min="0.01" step="0.01" placeholder="Amount" required />
          <input name="date" type="date" defaultValue={toIsoDate(now)} required />
          <button>Add entry</button>
        </form>
        {error && <p role="alert">{error}</p>}
      </section>
    </div>
  )
}
