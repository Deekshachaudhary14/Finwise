import { ProgressMeter } from '../components/ProgressMeter'
import { ResourceManager } from '../components/ResourceManager'
import { EXPENSE_CATEGORIES } from '../lib/constants'
import { formatRupees, toIsoDate } from '../lib/format'

const PAYMENT_METHODS = ['Cash', 'Card', 'UPI', 'Net banking']
const total = (rows: { [key: string]: unknown }[], key: string) =>
  rows.reduce((sum, row) => sum + Number(row[key] ?? 0), 0)

export function ShoppingTracker() {
  return (
    <ResourceManager
      table="shopping_records"
      idKey="shop_id"
      orderBy="purchase_date"
      title="Shopping tracker"
      intro="Record purchases, the store, how you paid and refund status. These records are separate from your expense totals."
      titleField="product_name"
      fields={[
        { name: 'product_name', label: 'Product', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'select', options: EXPENSE_CATEGORIES },
        { name: 'amount', label: 'Amount (₹)', type: 'number', required: true },
        { name: 'purchase_date', label: 'Date', type: 'date', required: true },
        { name: 'store', label: 'Store', type: 'text' },
        { name: 'payment_method', label: 'Paid with', type: 'select', options: PAYMENT_METHODS },
        { name: 'receipt_note', label: 'Receipt reference or link', type: 'text' },
        {
          name: 'refund_status',
          label: 'Refund',
          type: 'select',
          options: ['none', 'requested', 'refunded'],
        },
      ]}
      detail={(r) =>
        `${formatRupees(r.amount)} · ${r.purchase_date} · ${r.store ?? 'no store'} · refund: ${r.refund_status}`
      }
      summary={(rows) => (
        <p className="big">
          {formatRupees(
            total(
              rows.filter((r) => r.refund_status !== 'refunded'),
              'amount',
            ),
          )}
          <small>Spent, excluding refunded items</small>
        </p>
      )}
    />
  )
}

export function BillsAndSubscriptions() {
  const today = toIsoDate(new Date())
  return (
    <ResourceManager
      table="bills"
      idKey="bill_id"
      orderBy="due_date"
      title="Bills and subscriptions"
      intro="Track recurring payments, due dates and whether each one is paid."
      titleField="bill_name"
      fields={[
        { name: 'bill_name', label: 'Name', type: 'text', required: true },
        { name: 'kind', label: 'Type', type: 'select', options: ['Bill', 'Subscription'] },
        { name: 'amount', label: 'Amount (₹)', type: 'number', required: true },
        {
          name: 'frequency',
          label: 'Repeats',
          type: 'select',
          options: ['monthly', 'weekly', 'quarterly', 'yearly'],
        },
        { name: 'due_date', label: 'Next due date', type: 'date', required: true },
        { name: 'status', label: 'Status', type: 'select', options: ['unpaid', 'paid'] },
      ]}
      detail={(r) =>
        `${formatRupees(r.amount)} ${r.frequency} · due ${r.due_date} · ${
          r.status === 'unpaid' && r.due_date < today ? 'OVERDUE' : r.status
        }`
      }
      summary={(rows) => {
        const unpaid = rows.filter((r) => r.status === 'unpaid')
        const overdue = unpaid.filter((r) => r.due_date < today).length
        return (
          <p className="big">
            {formatRupees(total(unpaid, 'amount'))}
            <small>Unpaid in total · {overdue} overdue</small>
          </p>
        )
      }}
    />
  )
}

/** Months left to repay: n = -ln(1 - r*O/E) / ln(1 + r), r = monthly rate, O = outstanding, E = EMI. */
function monthsToRepay(outstanding: number, emi: number, annualRate: number) {
  if (!emi || emi <= 0) return 'no EMI set'
  const r = annualRate / 1200
  if (r === 0) return `about ${Math.ceil(outstanding / emi)} months left`
  if (r * outstanding >= emi) return 'EMI does not cover the interest'
  return `about ${Math.ceil(-Math.log(1 - (r * outstanding) / emi) / Math.log(1 + r))} months left`
}

export function LoansAndEmis() {
  return (
    <ResourceManager
      table="loans"
      idKey="loan_id"
      orderBy="next_due_date"
      title="Loans and EMIs"
      intro="Keep your loans, outstanding amounts and an estimate of how long repayment will take. Update the outstanding amount after each payment."
      titleField="lender"
      fields={[
        { name: 'lender', label: 'Lender or loan', type: 'text', required: true },
        { name: 'principal', label: 'Original amount (₹)', type: 'number', required: true },
        { name: 'outstanding', label: 'Outstanding (₹)', type: 'number', required: true },
        { name: 'interest_rate', label: 'Interest rate (% a year)', type: 'number' },
        { name: 'emi_amount', label: 'Monthly EMI (₹)', type: 'number' },
        { name: 'next_due_date', label: 'Next EMI date', type: 'date' },
      ]}
      detail={(r) =>
        `${formatRupees(r.outstanding)} left of ${formatRupees(r.principal)} · EMI ${formatRupees(r.emi_amount ?? 0)} · ${monthsToRepay(
          r.outstanding,
          r.emi_amount,
          r.interest_rate ?? 0,
        )}`
      }
      summary={(rows) => (
        <p className="big">
          {formatRupees(total(rows, 'outstanding'))}
          <small>Outstanding · {formatRupees(total(rows, 'emi_amount'))} in EMIs each month</small>
        </p>
      )}
    />
  )
}

export function InvestmentPortfolio() {
  return (
    <ResourceManager
      table="investments"
      idKey="investment_id"
      orderBy="investment_date"
      title="Investment portfolio"
      intro="Values are the ones you record yourself. This page does not use live market data."
      titleField="investment_type"
      fields={[
        {
          name: 'investment_type',
          label: 'Type',
          type: 'select',
          options: ['Stocks', 'Mutual fund', 'Fixed deposit', 'Gold', 'Crypto', 'Other'],
        },
        { name: 'invested_amount', label: 'Invested (₹)', type: 'number', required: true },
        { name: 'current_value', label: 'Current value (₹)', type: 'number', required: true },
        { name: 'investment_date', label: 'Date', type: 'date', required: true },
        { name: 'expected_return', label: 'Expected return (% a year)', type: 'number' },
      ]}
      detail={(r) =>
        `Invested ${formatRupees(r.invested_amount)} · now ${formatRupees(r.current_value)} · ${r.investment_date}`
      }
      summary={(rows) => {
        const value = total(rows, 'current_value')
        const types = [...new Set(rows.map((r) => r.investment_type as string))]
        return (
          <div className="card">
            <p className="big">
              {formatRupees(value)}
              <small>
                Recorded value, from {formatRupees(total(rows, 'invested_amount'))} invested
              </small>
            </p>
            {types.map((type) => (
              <ProgressMeter
                key={type}
                name={type}
                value={total(
                  rows.filter((r) => r.investment_type === type),
                  'current_value',
                )}
                max={value}
                plain
              />
            ))}
          </div>
        )
      }}
    />
  )
}
