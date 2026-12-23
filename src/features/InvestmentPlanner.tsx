import { useState } from 'react'
import { NumberField } from '../components/NumberField'
import { formatRupees } from '../lib/format'

export function InvestmentPlanner() {
  const [monthly, setMonthly] = useState(5000)
  const [years, setYears] = useState(10)
  const [rate, setRate] = useState(10)
  // Future value of a monthly SIP, paying at the start of each month:
  // FV = P x ((1 + r)^n - 1) / r x (1 + r), with r the monthly rate and n the number of months.
  const value = (annual: number) => {
    const r = annual / 1200,
      n = years * 12
    return r ? ((monthly * ((1 + r) ** n - 1)) / r) * (1 + r) : monthly * n
  }
  return (
    <section id="invest" className="wrap">
      <h2>Investment planner</h2>
      <div className="card grid-cards">
        <NumberField label="Monthly SIP (₹)" value={monthly} set={setMonthly} />
        <NumberField label="Years" value={years} set={(n) => setYears(Math.min(n, 50))} />
        <NumberField
          label="Assumed yearly return (%)"
          value={rate}
          set={(n) => setRate(Math.min(n, 30))}
        />
      </div>
      <div className="grid-cards">
        {(
          [
            ['Conservative', Math.max(rate - 3, 0)],
            ['Moderate', rate],
            ['Optimistic', rate + 3],
          ] as const
        ).map(([name, a], i) => (
          <div key={name} className={`card tint${i}`}>
            <h3>
              {name} ({a}%)
            </h3>
            <p className="stat">
              <b>{formatRupees(value(a))}</b>
            </p>
          </div>
        ))}
      </div>
      <p>
        You would invest {formatRupees(monthly * years * 12)}. These are estimates, not guaranteed
        returns.
      </p>
    </section>
  )
}
