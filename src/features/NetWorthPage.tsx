import { useEffect, useState } from 'react'
import { formatRupees } from '../lib/format'
import { supabase } from '../lib/supabase'
import { useAccounts } from './useAccounts'

const addUp = (rows: Record<string, number>[] | null, key: string) =>
  (rows ?? []).reduce((sum, row) => sum + Number(row[key]), 0)

/** Net worth = account balances + investments (assets) minus loans outstanding (liabilities). */
export function NetWorthPage() {
  const { accounts, loading, error } = useAccounts()
  const [investments, setInvestments] = useState(0)
  const [loans, setLoans] = useState(0)

  useEffect(() => {
    Promise.all([
      supabase.from('investments').select('current_value'),
      supabase.from('loans').select('outstanding'),
    ]).then(([inv, loan]) => {
      setInvestments(addUp(inv.data, 'current_value'))
      setLoans(addUp(loan.data, 'outstanding'))
    })
  }, [])

  const cash = accounts.reduce((sum, account) => sum + account.balance, 0)
  const assets = cash + investments
  const figures = [
    ['Assets', assets, `${formatRupees(cash)} in accounts, ${formatRupees(investments)} invested`],
    ['Liabilities', loans, 'Loans outstanding'],
    ['Net worth', assets - loans, 'Assets minus liabilities'],
  ] as const

  return (
    <section className="wrap">
      <h2>Net worth</h2>
      <p>
        Based on the balances and values you record. Investment values are not live market prices.
      </p>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="grid-cards">
          {figures.map(([label, value, note]) => (
            <div key={label} className="cardx">
              <p className="eyebrow">{label}</p>
              <p className="big">{formatRupees(value)}</p>
              <small>{note}</small>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
