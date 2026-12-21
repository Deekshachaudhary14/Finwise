import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from './supabase'

const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')

function Num({ label, value, set }: { label: string; value: number; set: (n: number) => void }) {
  return <label>{label}<input type="number" min="0" value={value || ''} onChange={e => set(Math.max(0, +e.target.value))} /></label>
}

export function Planner() {
  const [income, setIncome] = useState(50000)
  const [fixed, setFixed] = useState(20000)
  const [rate, setRate] = useState(20)
  const save = income * Math.min(rate, 100) / 100
  const spend = income - fixed - save
  return (
    <section id="planner" className="wrap">
      <h2>Income planner</h2>
      <div className="card grid-cards">
        <Num label="Monthly income (₹)" value={income} set={setIncome} />
        <Num label="Rent, EMIs and bills (₹)" value={fixed} set={setFixed} />
        <Num label="Save this % of income" value={rate} set={setRate} />
      </div>
      <div className="grid-cards">
        {([['Fixed costs', fixed], ['Savings', save], ['Everyday spending', spend]] as const).map(([name, v], i) => (
          <div key={name} className={`card tint${i}`}><h3>{name}</h3><p className="stat"><b>{inr(v)}</b> a month</p><p>{inr(v * 12)} a year</p></div>
        ))}
      </div>
      {spend < 0 && <p role="alert">This plan is {inr(-spend)} over your income. Lower the savings % or fixed costs.</p>}
    </section>
  )
}

export function Invest() {
  const [monthly, setMonthly] = useState(5000)
  const [years, setYears] = useState(10)
  const [rate, setRate] = useState(10)
  const value = (annual: number) => {
    const r = annual / 1200, n = years * 12
    return r ? monthly * ((1 + r) ** n - 1) / r * (1 + r) : monthly * n
  }
  return (
    <section id="invest" className="wrap">
      <h2>Investment planner</h2>
      <div className="card grid-cards">
        <Num label="Monthly SIP (₹)" value={monthly} set={setMonthly} />
        <Num label="Years" value={years} set={n => setYears(Math.min(n, 50))} />
        <Num label="Assumed yearly return (%)" value={rate} set={n => setRate(Math.min(n, 30))} />
      </div>
      <div className="grid-cards">
        {([['Conservative', Math.max(rate - 3, 0)], ['Moderate', rate], ['Optimistic', rate + 3]] as const).map(([name, a], i) => (
          <div key={name} className={`card tint${i}`}><h3>{name} ({a}%)</h3><p className="stat"><b>{inr(value(a))}</b></p></div>
        ))}
      </div>
      <p>You would invest {inr(monthly * years * 12)}. These are estimates, not guaranteed returns.</p>
    </section>
  )
}

type Goal = { goal_id: string; goal_name: string; target_amount: number; current_amount: number; target_date: string }
const monthsLeft = (d: string) => {
  const t = new Date(d), now = new Date()
  return Math.max(1, (t.getFullYear() - now.getFullYear()) * 12 + t.getMonth() - now.getMonth())
}

export function Trips() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [error, setError] = useState('')
  const load = async () => {
    const { data, error } = await supabase.from('financial_goals').select('*').order('target_date')
    if (error) setError(error.message); else setGoals(data)
  }
  useEffect(() => { load() }, [])
  const run = async (query: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await query
    setError(error?.message ?? ''); load()
    return !error
  }

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>
    const total = ['travel', 'stay', 'food', 'other'].reduce((s, k) => s + Number(f[k]), 0)
    if (total <= 0) return setError('Enter at least one cost.')
    const ok = await run(supabase.from('financial_goals').insert({ goal_name: f.name, target_amount: total, target_date: f.date, monthly_contribution: Math.ceil(total / monthsLeft(f.date)) }))
    if (ok) form.reset()
  }

  const years = [...new Set(goals.map(g => g.target_date.slice(0, 4)))]
  return (
    <section id="trips" className="wrap">
      <h2>Trips and goals</h2>
      <form onSubmit={add} className="card grid-cards">
        <input name="name" placeholder="Trip or goal name" required />
        <input name="date" type="date" aria-label="Target date" min={new Date().toLocaleDateString('en-CA')} required />
        {[['travel', 'Travel'], ['stay', 'Stay'], ['food', 'Food'], ['other', 'Other or goal amount']].map(([k, l]) => <input key={k} name={k} type="number" min="0" placeholder={`${l} (₹)`} />)}
        <button>Add plan</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {!goals.length && <p>No plans yet. Add your first trip above.</p>}
      {years.map(y => {
        const list = goals.filter(g => g.target_date.startsWith(y))
        return (
          <div key={y}>
            <h3>{y}: {inr(list.reduce((s, g) => s + Number(g.target_amount), 0))} planned</h3>
            <div className="grid-cards">{list.map(g => {
              const left = Math.max(g.target_amount - g.current_amount, 0)
              return (
                <article key={g.goal_id} className="card">
                  <h3>{g.goal_name}</h3>
                  <p>{inr(g.current_amount)} of {inr(g.target_amount)}, by {g.target_date}</p>
                  <progress value={g.current_amount} max={g.target_amount} />
                  <p>{left ? `Save ${inr(left / monthsLeft(g.target_date))} a month` : 'Fully saved 🎉'}</p>
                  <form onSubmit={async e => {
                    e.preventDefault(); const form = e.currentTarget
                    const add = Number(new FormData(form).get('add'))
                    if (await run(supabase.from('financial_goals').update({ current_amount: Number(g.current_amount) + add }).eq('goal_id', g.goal_id))) form.reset()
                  }}><input name="add" type="number" min="1" placeholder="Amount saved" required /><button>Add savings</button></form>
                  <button className="link" onClick={() => run(supabase.from('financial_goals').delete().eq('goal_id', g.goal_id))}>Delete</button>
                </article>
              )
            })}</div>
          </div>
        )
      })}
    </section>
  )
}
