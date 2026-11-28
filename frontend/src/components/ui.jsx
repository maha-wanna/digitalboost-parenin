import { useEffect, useId, useState } from 'react'
import { ArrowUpDown, Download, Search, X } from 'lucide-react'
import { downloadCSV } from '../lib/csv.js'
import { useStore } from '../store/AppStore.jsx'
import { can } from '../store/erp.js'

export const PageHeader = ({ title, subtitle, children }) => (
  <header className="page-head">
    <div><h1>{title}</h1><p>{subtitle}</p></div>
    <div className="actions">{children}</div>
  </header>
)

export const Card = ({ title, hint, action, children, className = '' }) => (
  <section className={`card ${className}`}>
    {title && (
      <div className="card-head">
        <div><h2>{title}</h2>{hint && <p>{hint}</p>}</div>
        {action}
      </div>
    )}
    {children}
  </section>
)

export const Kpi = ({ label, value, note, icon: Icon, tone = 'blue', onClick }) => {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag className="kpi" onClick={onClick}>
      <div className="kpi-top"><span>{label}</span>{Icon && <i className={`kpi-icon ${tone}`}><Icon size={18} /></i>}</div>
      <strong>{value}</strong>
      <small>{note}</small>
    </Tag>
  )
}

const TONES = {
  green: ['Paid', 'Completed', 'Returned', 'Received', 'Delivered', 'Accepted', 'Approved', 'Achieved', 'Pass', 'green', 'In stock'],
  red: ['Overdue', 'Rejected', 'High', 'Out of stock', 'Fail', 'red', 'Occurred', 'Cancelled'],
  amber: ['Waiting for parts', 'Low stock', 'Medium', 'Requested', 'At risk', 'Achieved late', 'amber', 'Submitted', 'Open', 'Unpaid'],
}

export function Badge({ value, label }) {
  const tone = Object.keys(TONES).find((t) => TONES[t].includes(value)) || 'blue'
  return <span className={`badge ${tone}`}>{label ?? value}</span>
}

// A button that is disabled when the selected demo role may not perform the action
export function ActionButton({ action, children, variant = 'primary', ...props }) {
  const { role } = useStore()
  const allowed = can(role, action)
  return (
    <button className={`btn ${variant}`} {...props} disabled={!allowed || props.disabled}
      title={allowed ? props.title : `Not available to the ${role} role`}>
      {children}
    </button>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>
          {t.label}{t.count > 0 && <em>{t.count}</em>}
        </button>
      ))}
    </div>
  )
}

export function Modal({ title, onClose, children, wide }) {
  const id = useId()
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="modal-head">
          <h3 id={id}>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

const initialValue = (f) => f.value ?? (f.type === 'checkbox' ? false : f.type === 'select' ? f.options[0]?.value ?? '' : '')

// Form dialog built from a field list. onSubmit returns true to close the dialog.
export function FormModal({ title, fields, submitLabel = 'Save', preview, onSubmit, onClose }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, initialValue(f)])))
  const set = (name, v) => setValues((old) => ({ ...old, [name]: v }))
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (onSubmit(values)) onClose() }}>
        <div className="form-grid">
          {fields.filter((f) => !f.when || f.when(values)).map((f, index) => (
            <label key={f.name} className={`field ${f.full ? 'full' : ''} ${f.type === 'checkbox' ? 'check' : ''}`}>
              <span>{f.label}</span>
              {f.type === 'select' ? (
                <select value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} autoFocus={index === 0}>
                  {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : f.type === 'checkbox' ? (
                <input type="checkbox" checked={values[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
              ) : (
                <input type={f.type || 'text'} value={values[f.name]} min={f.min} step={f.step} autoFocus={index === 0}
                  required={!f.optional} onChange={(e) => set(f.name, e.target.value)} />
              )}
            </label>
          ))}
        </div>
        {preview && <div className="preview">{preview(values)}</div>}
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary">{submitLabel}</button>
        </div>
      </form>
    </Modal>
  )
}

// columns: {key, label, value?(row) for sort/search/export, render?(row), align?}
export function DataTable({ columns, rows, name, filter, empty = 'No records yet.', pageSize = 8 }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All')
  const [sort, setSort] = useState(null)
  const [page, setPage] = useState(0)
  const get = (c, r) => (c.value ? c.value(r) : r[c.key])
  const options = filter ? [...new Set(rows.map(filter))].sort() : []
  const data = rows.filter(
    (r) => (status === 'All' || filter(r) === status) &&
      columns.some((c) => String(get(c, r) ?? '').toLowerCase().includes(query.trim().toLowerCase())),
  )
  if (sort) {
    const c = columns.find((x) => x.key === sort.key)
    data.sort((a, b) => {
      const x = get(c, a) ?? '', y = get(c, b) ?? ''
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.dir
    })
  }
  const pages = Math.max(1, Math.ceil(data.length / pageSize))
  const current = Math.min(page, pages - 1)
  return (
    <div>
      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input placeholder="Search…" aria-label="Search table" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0) }} />
        </div>
        {filter && (
          <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }}>
            <option value="All">All statuses</option>
            {options.map((o) => <option key={o}>{o}</option>)}
          </select>
        )}
        {name && (
          <button className="btn ghost push" onClick={() => downloadCSV(name, columns.filter((c) => c.label), data)}>
            <Download size={15} /> Export CSV
          </button>
        )}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.align} aria-sort={sort?.key === c.key ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}>
                  {c.label && (
                    <button onClick={() => setSort({ key: c.key, dir: sort?.key === c.key ? -sort.dir : 1 })}>
                      {c.label}<ArrowUpDown size={11} />
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(current * pageSize, (current + 1) * pageSize).map((r) => (
              <tr key={r.id}>
                {columns.map((c) => <td key={c.key} className={c.align}>{c.render ? c.render(r) : get(c, r)}</td>)}
              </tr>
            ))}
            {!data.length && <tr><td colSpan={columns.length} className="empty">{rows.length ? 'No matching records.' : empty}</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="pager">
          <span>{data.length} records · page {current + 1} of {pages}</span>
          <button className="btn ghost" disabled={!current} onClick={() => setPage(current - 1)}>Previous</button>
          <button className="btn ghost" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</button>
        </div>
      )}
    </div>
  )
}
