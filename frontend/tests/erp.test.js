import { test } from 'node:test'
import assert from 'node:assert/strict'
import { can, runAction } from '../src/store/erp.js'
import { createSeed } from '../src/data/seed.js'
import { alerts, kpis, monthlyRevenue } from '../src/store/selectors.js'
import { toCSV } from '../src/lib/csv.js'

const NOW = '2026-11-27'
const seed = createSeed(NOW)
const item = (s, sku) => s.items.find((i) => i.sku === sku)
const run = (s, name, payload) => runAction(s, name, payload, NOW).state

test('rental reduces stock, creates an invoice and updates the dashboard', () => {
  const forklift = item(seed, 'EQ-FL3')
  const next = run(seed, 'createRental', { customerId: seed.customers[0].id, itemId: forklift.id, qty: '2', days: '5' })
  assert.equal(item(next, 'EQ-FL3').qty, forklift.qty - 2)
  assert.equal(next.invoices[0].subtotal, 2 * 5 * 220)
  assert.equal(next.invoices[0].total, 2618)
  assert.equal(kpis(next, NOW).activeRentals, kpis(seed, NOW).activeRentals + 1)
  assert.equal(kpis(next, NOW).revenue, kpis(seed, NOW).revenue + 2200)
  const back = run(next, 'returnRental', { id: next.rentals[0].id })
  assert.equal(item(back, 'EQ-FL3').qty, forklift.qty)
  assert.throws(() => run(back, 'returnRental', { id: next.rentals[0].id }), /already closed/)
})

test('a rejected action leaves the data unchanged', () => {
  const copy = structuredClone(seed)
  const base = { customerId: seed.customers[0].id, itemId: item(seed, 'EQ-FL3').id, days: 3 }
  for (const qty of [999, 0, -1, 1.5, '']) assert.throws(() => run(seed, 'createRental', { ...base, qty }))
  assert.deepEqual(seed, copy)
})

test('purchase must be approved, then receipt adds stock and a payable', () => {
  const part = item(seed, 'SP-SEAL')
  let s = run(seed, 'createPurchase', { itemId: part.id, supplierId: seed.suppliers[0].id, qty: 10 })
  const id = s.purchases[0].id
  assert.throws(() => run(s, 'orderPurchase', { id }), /approved/)
  assert.throws(() => run(s, 'receivePurchase', { id }))
  s = run(run(run(s, 'approvePurchase', { id }), 'orderPurchase', { id }), 'receivePurchase', { id })
  assert.equal(item(s, 'SP-SEAL').qty, part.qty + 10)
  assert.equal(s.bills[0].poId, id)
  assert.throws(() => run(s, 'receivePurchase', { id }))
})

test('service: shortage raises a purchase, receipt unblocks, completion invoices', () => {
  const part = item(seed, 'SP-SEAL')
  let s = run(seed, 'createTicket', { customerId: seed.customers[0].id, subject: 'Leak', technician: 'T' })
  const id = s.tickets[0].id
  s = run(s, 'startTicket', { id })
  s = run(s, 'issuePart', { id, itemId: item(s, 'SP-AIR').id, qty: 1 })
  s = run(s, 'createTicket', { customerId: seed.customers[1].id, subject: 'Other', technician: 'T' })
  const need = part.qty + 3
  s = run(s, 'issuePart', { id, itemId: part.id, qty: need })
  const ticket = () => s.tickets.find((t) => t.id === id)
  assert.equal(ticket().status, 'Waiting for parts')
  assert.throws(() => run(s, 'completeTicket', { id, hours: 1 }), /missing parts/)
  const po = ticket().waitingFor.poId
  s = run(run(run(s, 'approvePurchase', { id: po }), 'orderPurchase', { id: po }), 'receivePurchase', { id: po })
  s = run(s, 'issuePart', { id, itemId: part.id, qty: need })
  s = run(s, 'completeTicket', { id, hours: 2 })
  assert.equal(s.invoices[0].sourceId, id)
  assert.equal(s.invoices[0].subtotal, 120 + 58 + need * 160)
})

test('quotation converts once at the agreed amount', () => {
  const quote = seed.quotes.find((q) => q.kind === 'Rental')
  const s = run(seed, 'convertQuote', { id: quote.id })
  assert.equal(s.invoices[0].subtotal, quote.amount)
  assert.throws(() => run(s, 'convertQuote', { id: quote.id }))
})

test('payments reduce receivables and cannot be recorded twice', () => {
  const inv = seed.invoices.find((i) => i.status === 'Unpaid')
  const s = run(seed, 'recordPayment', { id: inv.id })
  assert.ok(Math.abs(kpis(seed, NOW).receivables - kpis(s, NOW).receivables - inv.total) < 0.001)
  assert.throws(() => run(s, 'recordPayment', { id: inv.id }))
})

test('demo data is consistent', () => {
  assert.ok(seed.items.every((i) => i.qty >= 0))
  for (const i of seed.items) {
    const total = seed.movements.filter((m) => m.itemId === i.id).reduce((t, m) => t + m.qty, 0)
    assert.equal(total, i.qty)
  }
  assert.equal(monthlyRevenue(seed, NOW).length, 6)
  assert.ok(alerts(seed, NOW).length > 0)
})

test('roles and safe CSV export', () => {
  assert.ok(can('Management', 'approvePurchase'))
  assert.ok(!can('Purchasing', 'approvePurchase'))
  assert.ok(!can('Finance', 'createRental'))
  assert.match(toCSV([{ key: 'a', label: 'A' }], [{ a: '=1+1' }]), /"'=1\+1"/)
  assert.match(toCSV([{ key: 'a', label: 'A' }], [{ a: -5 }]), /"-5"/)
})
