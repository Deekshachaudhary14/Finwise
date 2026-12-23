/** Formats a number as Indian rupees, e.g. 125000 -> "₹1,25,000". */
export const formatRupees = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)

/** Local calendar date as YYYY-MM-DD, the format Postgres `date` columns use. */
export const toIsoDate = (date: Date) => date.toLocaleDateString('en-CA')

/** Adds up the `amount` field of a list of records. */
export const sumAmounts = (rows: { amount: number }[]) =>
  rows.reduce((total, row) => total + Number(row.amount), 0)
