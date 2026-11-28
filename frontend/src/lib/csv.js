export function toCSV(columns, rows) {
  const cell = (v) => {
    let s = v === null || v === undefined ? '' : String(v)
    // Stop spreadsheet programs from treating typed text as a formula
    if (typeof v === 'string' && /^[=+\-@]/.test(s)) s = `'${s}`
    return `"${s.replace(/"/g, '""')}"`
  }
  const head = columns.map((c) => cell(c.label)).join(',')
  const body = rows.map((r) => columns.map((c) => cell(c.value ? c.value(r) : r[c.key])).join(','))
  return [head, ...body].join('\r\n')
}

export function downloadCSV(name, columns, rows) {
  const blob = new Blob(['﻿' + toCSV(columns, rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
