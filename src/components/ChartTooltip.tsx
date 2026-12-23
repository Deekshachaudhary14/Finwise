import { formatRupees } from '../lib/format'

/** Custom Recharts tooltip: a small frosted card listing each series value. */
export function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="tip">
      <b>{label}</b>
      {payload.map((p: any) => (
        <div key={p.dataKey}>
          {p.name}: {formatRupees(p.value)}
        </div>
      ))}
    </div>
  )
}
