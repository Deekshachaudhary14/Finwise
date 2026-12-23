import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { toIsoDate } from '../lib/format'
import { supabase } from '../lib/supabase'

export type Field = {
  name: string
  label: string
  type: 'text' | 'number' | 'date' | 'select'
  options?: string[]
  required?: boolean
}

// Rows come straight from Supabase, whose client is untyped here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>

type ResourceManagerProps = {
  table: string
  idKey: string
  title: string
  intro: string
  orderBy: string
  fields: Field[]
  titleField: string
  detail: (row: Row) => string
  summary?: (rows: Row[]) => ReactNode
}

/**
 * Generic list + add/edit/delete page for one Supabase table.
 * Each module (shopping, bills, loans, investments) is just a configuration of this component.
 */
export function ResourceManager(props: ResourceManagerProps) {
  const { table, idKey, title, intro, orderBy, fields, titleField, detail, summary } = props
  const [rows, setRows] = useState<Row[] | null>(null)
  const [editing, setEditing] = useState<Row | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(orderBy, { ascending: false })
    if (error) return setError(error.message)
    setRows(data)
    setError('')
  }, [table, orderBy])

  useEffect(() => {
    load()
    const channel = supabase
      .channel(`manage-${table}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => load())
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [table, load])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const payload: Row = {}
    for (const field of fields) {
      const raw = String(values.get(field.name) ?? '')
      payload[field.name] = raw === '' ? null : field.type === 'number' ? Number(raw) : raw
    }
    const query = editing
      ? supabase.from(table).update(payload).eq(idKey, editing[idKey])
      : supabase.from(table).insert(payload)
    const { error } = await query
    if (error) return setError(error.message)
    setEditing(null)
    form.reset()
    load()
  }

  async function remove(row: Row) {
    if (!window.confirm('Delete this record?')) return
    const { error } = await supabase.from(table).delete().eq(idKey, row[idKey])
    if (error) setError(error.message)
    load()
  }

  return (
    <section className="wrap">
      <h2>{title}</h2>
      <p>{intro}</p>
      {rows && summary?.(rows)}
      <form key={editing ? editing[idKey] : 'new'} onSubmit={save} className="card grid-cards">
        {fields.map((field) => (
          <label key={field.name}>
            {field.label}
            {field.type === 'select' ? (
              <select name={field.name} defaultValue={editing?.[field.name] ?? undefined}>
                {field.options?.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            ) : (
              <input
                name={field.name}
                type={field.type}
                step={field.type === 'number' ? '0.01' : undefined}
                required={field.required}
                defaultValue={
                  editing?.[field.name] ?? (field.type === 'date' ? toIsoDate(new Date()) : '')
                }
              />
            )}
          </label>
        ))}
        <button>{editing ? 'Save changes' : 'Add'}</button>
        {editing && (
          <button type="button" className="link" onClick={() => setEditing(null)}>
            Cancel
          </button>
        )}
      </form>
      {error && <p role="alert">{error}</p>}
      {rows === null && !error && <p>Loading…</p>}
      {rows?.length === 0 && <p>No records yet. Add your first one above.</p>}
      <ul className="list">
        {rows?.map((row) => (
          <li key={row[idKey]}>
            <span>
              <b>{row[titleField]}</b>
              <small>{detail(row)}</small>
            </span>
            <span className="amt">
              <button className="link" onClick={() => setEditing(row)}>
                Edit
              </button>
              <button className="link" onClick={() => remove(row)}>
                Delete
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
