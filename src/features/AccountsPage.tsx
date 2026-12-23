import { useState, type FormEvent } from 'react'
import { formatRupees, toIsoDate } from '../lib/format'
import { supabase } from '../lib/supabase'
import { useAccounts, type AccountWithBalance } from './useAccounts'

export function AccountsPage() {
  const { accounts, loading, error, reload } = useAccounts()
  const [message, setMessage] = useState('')

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>
    const { error } = await supabase.from('accounts').insert({
      account_name: values.name,
      account_type: values.type,
      opening_balance: Number(values.opening || 0),
    })
    setMessage(error?.message ?? '')
    if (!error) form.reset()
    reload()
  }

  async function record(account: AccountWithBalance, kind: string, amount: number) {
    const base = { amount, transaction_date: toIsoDate(new Date()), account_id: account.account_id }
    const { error } =
      kind === 'Deposit'
        ? await supabase.from('income').insert({ ...base, income_source: 'Deposit' })
        : await supabase.from('expenses').insert({ ...base, category: 'Withdrawal' })
    setMessage(error?.message ?? '')
    reload()
  }

  async function remove(account: AccountWithBalance) {
    if (!window.confirm('Delete this account? Its transactions stay but are no longer linked.'))
      return
    const { error } = await supabase.from('accounts').delete().eq('account_id', account.account_id)
    setMessage(error?.message ?? '')
    reload()
  }

  return (
    <section className="wrap">
      <h2>Accounts</h2>
      <p>
        Bank accounts, savings and cash wallets. Deposits are recorded as income and withdrawals as
        expenses.
      </p>
      <form onSubmit={createAccount} className="card grid-cards">
        <input name="name" placeholder="Account name" required />
        <select name="type" aria-label="Account type">
          <option value="bank">bank</option>
          <option value="savings">savings</option>
          <option value="cash wallet">cash wallet</option>
        </select>
        <input name="opening" type="number" step="0.01" placeholder="Opening balance (₹)" />
        <button>Add account</button>
      </form>
      {(error || message) && <p role="alert">{error || message}</p>}
      {loading && <p>Loading…</p>}
      {!loading && !accounts.length && <p>No accounts yet. Add your first one above.</p>}
      <div className="grid-cards">
        {accounts.map((account) => (
          <article key={account.account_id} className="cardx">
            <p className="eyebrow">{account.account_type}</p>
            <h3>{account.account_name}</h3>
            <p className="big">{formatRupees(account.balance)}</p>
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault()
                const form = event.currentTarget
                const values = new FormData(form)
                record(account, String(values.get('kind')), Number(values.get('amount')))
                form.reset()
              }}
            >
              <select name="kind" aria-label="Deposit or withdrawal">
                <option>Deposit</option>
                <option>Withdrawal</option>
              </select>
              <input
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Amount"
                required
              />
              <button>Record</button>
            </form>
            <ul className="list">
              {account.entries.slice(0, 5).map((entry) => (
                <li key={entry.id}>
                  <span>
                    {entry.label}
                    <small>{entry.date}</small>
                  </span>
                  <span className="amt">
                    {entry.direction === 'in' ? '+' : '−'}
                    {formatRupees(entry.amount)}
                  </span>
                </li>
              ))}
            </ul>
            <button className="link" onClick={() => remove(account)}>
              Delete account
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
