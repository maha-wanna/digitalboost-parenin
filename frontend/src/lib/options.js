export const opts = (list, label) => list.map((x) => ({ value: x.id, label: label ? label(x) : x.name }))
export const simple = (list) => list.map((x) => ({ value: x, label: x }))
export const nameOf = (list, id) => list.find((x) => x.id === id)?.name || '—'
