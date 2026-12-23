import { useState } from 'react'
import { NumberField } from '../components/NumberField'
import { formatRupees } from '../lib/format'

export function IncomePlanner() {
  const [income, setIncome] = useState(50000)
  const [fixed, setFixed] = useState(20000)
  const [rate, setRate] = useState(20)
  // Savings are a % of income; what is left after fixed costs and savings is everyday spending.
  const save = (income * Math.min(rate, 100)) / 100
  const spend = income - fixed - save
  return (
    <section id="planner" className="wrap">
      <h2>Income planner</h2>
      <div className="card grid-cards">
        <NumberField label="Monthly income (₹)" value={income} set={setIncome} />
        <NumberField label="Rent, EMIs and bills (₹)" value={fixed} set={setFixed} />
        <NumberField label="Save this % of income" value={rate} set={setRate} />
      </div>
      <div className="grid-cards">
        {(
          [
            ['Fixed costs', fixed],
            ['Savings', save],
            ['Everyday spending', spend],
          ] as const
        ).map(([name, v], i) => (
          <div key={name} className={`card tint${i}`}>
            <h3>{name}</h3>
            <p className="stat">
              <b>{formatRupees(v)}</b> a month
            </p>
            <p>{formatRupees(v * 12)} a year</p>
          </div>
        ))}
      </div>
      {spend < 0 && (
        <p role="alert">
          This plan is {formatRupees(-spend)} over your income. Lower the savings % or fixed costs.
        </p>
      )}
    </section>
  )
}
