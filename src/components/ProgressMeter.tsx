import { formatRupees } from '../lib/format'

/** Labelled progress bar. `plain` hides the "of limit" text and the over-budget colour. */
export function ProgressMeter({
  name,
  value,
  max,
  plain,
}: {
  name: string
  value: number
  max: number
  plain?: boolean
}) {
  const used = max ? value / max : 0
  return (
    <div className="meter">
      <p>
        <b>{name}</b>
        <span>
          {formatRupees(value)}
          {plain ? '' : ` of ${formatRupees(max)}`}
        </span>
      </p>
      <div className="track">
        <div
          style={{ width: `${Math.min(used, 1) * 100}%` }}
          className={!plain && used > 1 ? 'over' : ''}
        />
      </div>
    </div>
  )
}
