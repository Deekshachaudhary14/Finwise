import { useEffect, useState, type FormEvent } from 'react'
import { formatRupees } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Goal } from '../lib/types'

// Whole months until the target date, never below 1 so the monthly amount stays finite.
const monthsLeft = (d: string) => {
  const t = new Date(d),
    now = new Date()
  return Math.max(1, (t.getFullYear() - now.getFullYear()) * 12 + t.getMonth() - now.getMonth())
}

export function TripsAndGoals() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [error, setError] = useState('')
  const load = async () => {
    const { data, error } = await supabase.from('financial_goals').select('*').order('target_date')
    if (error) setError(error.message)
    else setGoals(data)
  }
  useEffect(() => {
    load()
  }, [])
  const run = async (query: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await query
    setError(error?.message ?? '')
    load()
    return !error
  }

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>
    const total = ['travel', 'stay', 'food', 'other'].reduce((s, k) => s + Number(f[k]), 0)
    if (total <= 0) return setError('Enter at least one cost.')
    const ok = await run(
      supabase.from('financial_goals').insert({
        goal_name: f.name,
        target_amount: total,
        target_date: f.date,
        monthly_contribution: Math.ceil(total / monthsLeft(f.date)),
      }),
    )
    if (ok) form.reset()
  }

  const years = [...new Set(goals.map((g) => g.target_date.slice(0, 4)))]
  return (
    <section id="trips" className="wrap">
      <h2>Trips and goals</h2>
      <form onSubmit={add} className="card grid-cards">
        <input name="name" placeholder="Trip or goal name" required />
        <input
          name="date"
          type="date"
          aria-label="Target date"
          min={new Date().toLocaleDateString('en-CA')}
          required
        />
        {[
          ['travel', 'Travel'],
          ['stay', 'Stay'],
          ['food', 'Food'],
          ['other', 'Other or goal amount'],
        ].map(([k, l]) => (
          <input key={k} name={k} type="number" min="0" placeholder={`${l} (₹)`} />
        ))}
        <button>Add plan</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {!goals.length && <p>No plans yet. Add your first trip above.</p>}
      {years.map((y) => {
        const list = goals.filter((g) => g.target_date.startsWith(y))
        return (
          <div key={y}>
            <h3>
              {y}: {formatRupees(list.reduce((s, g) => s + Number(g.target_amount), 0))} planned
            </h3>
            <div className="grid-cards">
              {list.map((g) => {
                const left = Math.max(g.target_amount - g.current_amount, 0)
                return (
                  <article key={g.goal_id} className="card">
                    <h3>{g.goal_name}</h3>
                    <p>
                      {formatRupees(g.current_amount)} of {formatRupees(g.target_amount)}, by{' '}
                      {g.target_date}
                    </p>
                    <progress value={g.current_amount} max={g.target_amount} />
                    <p>
                      {left
                        ? `Save ${formatRupees(left / monthsLeft(g.target_date))} a month`
                        : 'Fully saved'}
                    </p>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault()
                        const form = e.currentTarget
                        const add = Number(new FormData(form).get('add'))
                        if (
                          await run(
                            supabase
                              .from('financial_goals')
                              .update({ current_amount: Number(g.current_amount) + add })
                              .eq('goal_id', g.goal_id),
                          )
                        )
                          form.reset()
                      }}
                    >
                      <input name="add" type="number" min="1" placeholder="Amount saved" required />
                      <button>Add savings</button>
                    </form>
                    <button
                      className="link"
                      onClick={() =>
                        run(supabase.from('financial_goals').delete().eq('goal_id', g.goal_id))
                      }
                    >
                      Delete
                    </button>
                  </article>
                )
              })}
            </div>
          </div>
        )
      })}
    </section>
  )
}
