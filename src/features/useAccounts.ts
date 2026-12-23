import { useCallback, useEffect, useState } from 'react'
import { sumAmounts } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Account } from '../lib/types'

export type AccountEntry = {
  id: string
  accountId: string
  date: string
  label: string
  amount: number
  direction: 'in' | 'out'
}
export type AccountWithBalance = Account & { balance: number; entries: AccountEntry[] }

/**
 * Loads accounts with their balances. Balance = opening balance + income - expenses
 * recorded against the account, so it can never drift from the transaction history.
 */
export function useAccounts() {
  const [accounts, setAccounts] = useState<AccountWithBalance[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    const [acc, inc, exp] = await Promise.all([
      supabase.from('accounts').select('*').order('account_name'),
      supabase
        .from('income')
        .select('income_id,income_source,amount,transaction_date,account_id')
        .not('account_id', 'is', null),
      supabase
        .from('expenses')
        .select('expense_id,category,amount,transaction_date,account_id')
        .not('account_id', 'is', null),
    ])
    const failure = acc.error ?? inc.error ?? exp.error
    if (failure) {
      setError(failure.message)
    } else {
      const entries: AccountEntry[] = [
        ...(inc.data ?? []).map((r) => ({
          id: r.income_id,
          accountId: r.account_id,
          date: r.transaction_date,
          label: r.income_source,
          amount: Number(r.amount),
          direction: 'in' as const,
        })),
        ...(exp.data ?? []).map((r) => ({
          id: r.expense_id,
          accountId: r.account_id,
          date: r.transaction_date,
          label: r.category,
          amount: Number(r.amount),
          direction: 'out' as const,
        })),
      ]
      setAccounts(
        (acc.data ?? []).map((account: Account) => {
          const own = entries
            .filter((e) => e.accountId === account.account_id)
            .sort((a, b) => b.date.localeCompare(a.date))
          const net =
            sumAmounts(own.filter((e) => e.direction === 'in')) -
            sumAmounts(own.filter((e) => e.direction === 'out'))
          return { ...account, balance: Number(account.opening_balance) + net, entries: own }
        }),
      )
      setError('')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    reload()
    const channel = supabase.channel('accounts-balances')
    for (const table of ['accounts', 'income', 'expenses']) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => reload())
    }
    channel.subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [reload])

  return { accounts, loading, error, reload }
}
