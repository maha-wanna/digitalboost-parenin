// Every dashboard figure is calculated here from module records.
import { addDays, today } from '../lib/format.js'

const sum = (list, f) => list.reduce((t, x) => t + f(x), 0)
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null)

export const OPEN_PO = ['Requested', 'Approved', 'Ordered']

export const rentedQty = (erp, itemId) =>
  sum(erp.rentals.filter((r) => r.itemId === itemId && r.status === 'Active'), (r) => r.qty)

export function monthlyRevenue(erp, now = today(), months = 6) {
  const [y, m] = now.split('-').map(Number)
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(y, m - months + i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const list = erp.invoices.filter((v) => v.date.startsWith(key))
    const by = (src) => sum(list.filter((v) => v.source === src), (v) => v.subtotal)
    return { month: d.toLocaleDateString('en-GB', { month: 'short' }), Rental: by('Rental'), Sale: by('Sale'), Service: by('Service') }
  })
}

export function kpis(erp, now = today()) {
  const equipment = erp.items.filter((i) => i.type === 'equipment')
  const available = sum(equipment, (i) => i.qty)
  const rented = sum(erp.rentals.filter((r) => r.status === 'Active'), (r) => r.qty)
  const unpaid = erp.invoices.filter((i) => i.status === 'Unpaid')
  const received = erp.purchases.filter((p) => p.status === 'Received')
  const completed = erp.tickets.filter((t) => t.status === 'Completed')
  const since = addDays(now, -30)
  return {
    revenue: sum(erp.invoices, (i) => i.subtotal),
    revenue30: sum(erp.invoices.filter((i) => i.date > since), (i) => i.subtotal),
    collected: sum(erp.invoices.filter((i) => i.status === 'Paid'), (i) => i.total),
    receivables: sum(unpaid, (i) => i.total),
    overdueReceivables: sum(unpaid.filter((i) => i.dueDate < now), (i) => i.total),
    payables: sum(erp.bills.filter((b) => b.status === 'Unpaid'), (b) => b.total),
    activeRentals: erp.rentals.filter((r) => r.status === 'Active').length,
    available, rented,
    utilisation: pct(rented, rented + available),
    partsValue: sum(erp.items.filter((i) => i.type === 'part'), (i) => i.qty * i.unitCost),
    lowStock: erp.items.filter((i) => i.qty <= i.reorderPoint).length,
    openPO: erp.purchases.filter((p) => OPEN_PO.includes(p.status)).length,
    openPOValue: sum(erp.purchases.filter((p) => OPEN_PO.includes(p.status)), (p) => p.total),
    onTimeDelivery: pct(received.filter((p) => p.receivedDate <= p.expected).length, received.length),
    openTickets: erp.tickets.filter((t) => t.status !== 'Completed').length,
    onTimeService: pct(completed.filter((t) => t.closedDate <= t.due).length, completed.length),
  }
}

export function alerts(erp, now = today()) {
  const name = (id) => erp.items.find((i) => i.id === id)?.name
  const out = []
  erp.rentals.filter((r) => r.status === 'Active' && r.due < now).forEach((r) =>
    out.push({ level: 'high', page: 'sales', text: `${r.id} is overdue for return (${name(r.itemId)})` }))
  erp.tickets.filter((t) => t.status !== 'Completed' && t.due < now).forEach((t) =>
    out.push({ level: 'high', page: 'service', text: `${t.id} is past its service due date` }))
  erp.items.filter((i) => i.qty <= i.reorderPoint).forEach((i) =>
    out.push({ level: i.qty === 0 ? 'high' : 'medium', page: 'inventory', text: `Low stock: ${i.name} (${i.qty} left, reorder at ${i.reorderPoint})` }))
  erp.purchases.filter((p) => p.status === 'Ordered' && p.expected < now).forEach((p) =>
    out.push({ level: 'medium', page: 'purchasing', text: `${p.id} delivery is late` }))
  erp.purchases.filter((p) => p.status === 'Requested').forEach((p) =>
    out.push({ level: 'low', page: 'purchasing', text: `${p.id} is waiting for approval` }))
  erp.invoices.filter((v) => v.status === 'Unpaid' && v.dueDate < now).forEach((v) =>
    out.push({ level: 'medium', page: 'finance', text: `${v.id} payment is overdue` }))
  const order = { high: 0, medium: 1, low: 2 }
  return out.sort((a, b) => order[a.level] - order[b.level])
}
