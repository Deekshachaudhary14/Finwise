export function NumberField({
  label,
  value,
  set,
}: {
  label: string
  value: number
  set: (n: number) => void
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        min="0"
        value={value || ''}
        onChange={(e) => set(Math.max(0, +e.target.value))}
      />
    </label>
  )
}
