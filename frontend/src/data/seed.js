// Fictional demonstration data. It is built by running the real business rules with past dates,
// so stock, invoices and supplier bills always agree with each other.
import { emptyERP, runAction } from '../store/erp.js'
import { addDays, today } from '../lib/format.js'

export function createSeed(now = today()) {
  let s = emptyERP()
  const run = (name, payload, ago = 0) => {
    s = runAction(s, name, payload, addDays(now, -ago)).state
  }

  ;[
    ['Client Alpha Construction (demo)', 'Contact A', 'Tunis'],
    ['Client Beta Logistics (demo)', 'Contact B', 'Ben Arous'],
    ['Client Gamma Industries (demo)', 'Contact C', 'Sfax'],
    ['Client Delta Agro (demo)', 'Contact D', 'Manouba'],
    ['Client Epsilon Works (demo)', 'Contact E', 'Sousse'],
  ].forEach(([name, contact, city]) => run('addCustomer', { name, contact, city }, 200))

  ;[
    ['Supplier North Parts (demo)', 'Desk 1', 7],
    ['Supplier Medina Equipment (demo)', 'Desk 2', 14],
    ['Supplier Lac Hydraulics (demo)', 'Desk 3', 10],
  ].forEach(([name, contact, leadDays]) => run('addSupplier', { name, contact, leadDays }, 200))

  const item = (sku, name, type, category, qty, reorderPoint, reorderQty, unitCost, price) =>
    run('addItem', { sku, name, type, category, qty, reorderPoint, reorderQty, unitCost, price }, 190)

  item('EQ-FL3', 'Forklift 3 t', 'equipment', 'Handling', 8, 2, 2, 68000, 220)
  item('EQ-GEN100', 'Generator 100 kVA', 'equipment', 'Power', 6, 2, 1, 42000, 180)
  item('EQ-CMP', 'Mobile air compressor', 'equipment', 'Air', 7, 2, 2, 23000, 110)
  item('EQ-SCL', 'Scissor lift 10 m', 'equipment', 'Access', 5, 1, 1, 36000, 150)
  item('EQ-TEL', 'Telehandler 14 m', 'equipment', 'Handling', 3, 1, 1, 145000, 390)
  item('SP-OIL', 'Oil filter', 'part', 'Filters', 60, 20, 50, 18, 32)
  item('SP-AIR', 'Air filter', 'part', 'Filters', 34, 15, 40, 35, 58)
  item('SP-HYD', 'Hydraulic hose', 'part', 'Hydraulics', 14, 10, 25, 75, 120)
  item('SP-BAT', 'Battery 12 V 140 Ah', 'part', 'Electrical', 9, 4, 8, 410, 590)
  item('SP-BLT', 'Drive belt', 'part', 'Mechanical', 7, 8, 20, 42, 75)
  item('SP-BRK', 'Brake pad kit', 'part', 'Mechanical', 11, 6, 12, 130, 210)
  item('SP-SEAL', 'Cylinder seal kit', 'part', 'Hydraulics', 2, 5, 15, 95, 160)

  const id = (list, key, value) => s[list].find((x) => x[key] === value).id
  const cus = (n) => s.customers[n].id
  const sup = (n) => s.suppliers[n].id
  const itm = (sku) => id('items', 'sku', sku)

  // Closed rentals spread over the previous months
  ;[
    [170, 0, 'EQ-FL3', 2, 12], [158, 1, 'EQ-GEN100', 1, 10], [141, 2, 'EQ-CMP', 2, 8],
    [128, 3, 'EQ-SCL', 1, 14], [112, 4, 'EQ-TEL', 1, 11], [96, 0, 'EQ-GEN100', 2, 12],
    [83, 1, 'EQ-FL3', 3, 10], [68, 2, 'EQ-TEL', 1, 15], [51, 3, 'EQ-CMP', 3, 12], [38, 4, 'EQ-FL3', 2, 18],
  ].forEach(([ago, c, sku, qty, days]) => {
    run('createRental', { customerId: cus(c), itemId: itm(sku), qty, days }, ago)
    const rental = s.rentals[0]
    run('returnRental', { id: rental.id }, ago - days)
    run('recordPayment', { id: rental.invoiceId }, Math.max(ago - 22, 0))
  })

  // Parts sales
  ;[[135, 0, 'SP-OIL', 18], [102, 2, 'SP-HYD', 6], [74, 1, 'SP-BAT', 3], [44, 3, 'SP-AIR', 12], [12, 4, 'SP-BRK', 3]].forEach(
    ([ago, c, sku, qty]) => {
      run('createSale', { customerId: cus(c), itemId: itm(sku), qty }, ago)
      if (ago > 30) run('recordPayment', { id: s.sales[0].invoiceId }, ago - 20)
    },
  )

  // Replenishment history
  const buy = (ago, sku, supplier, qty, receivedAgo, pay) => {
    run('createPurchase', { itemId: itm(sku), supplierId: sup(supplier), qty }, ago)
    const po = s.purchases[0].id
    run('approvePurchase', { id: po }, ago - 1)
    run('orderPurchase', { id: po }, ago - 1)
    if (receivedAgo !== null) {
      run('receivePurchase', { id: po }, receivedAgo)
      if (pay) run('payBill', { id: s.bills[0].id }, Math.max(receivedAgo - 20, 0))
    }
  }
  buy(120, 'SP-OIL', 0, 30, 114, true)
  buy(80, 'SP-HYD', 2, 10, 68, true)
  buy(35, 'SP-BAT', 0, 4, 29, false)
  buy(24, 'SP-BLT', 0, 20, null) // late delivery, drives an alert
  run('createPurchase', { itemId: itm('SP-AIR'), supplierId: sup(0), qty: 20 }, 2)

  // Service history and open requests
  const service = (ago, c, subject, priority, tech, doneAfter, hours) => {
    run('createTicket', { customerId: cus(c), subject, priority, technician: tech }, ago)
    const t = s.tickets[0].id
    if (doneAfter === null) return t
    run('startTicket', { id: t }, ago)
    run('completeTicket', { id: t, hours }, ago - doneAfter)
    run('recordPayment', { id: s.tickets[0].invoiceId }, Math.max(ago - doneAfter - 15, 0))
    return t
  }
  service(147, 1, 'Forklift annual maintenance', 'Medium', 'Technician 1', 3, 9)
  service(90, 2, 'Compressor pressure fault', 'High', 'Technician 2', 4, 12)
  service(55, 0, 'Generator load test', 'Low', 'Technician 3', 2, 6)
  service(21, 3, 'Scissor lift inspection', 'Medium', 'Technician 1', 4, 7)
  const a = service(6, 4, 'Hydraulic leak on telehandler', 'High', 'Technician 2', null)
  run('startTicket', { id: a }, 5)
  run('issuePart', { id: a, itemId: itm('SP-SEAL'), qty: 4 }, 5)
  const b = service(3, 0, 'Forklift brake service', 'Medium', 'Technician 3', null)
  run('startTicket', { id: b }, 2)
  service(1, 1, 'Generator does not start', 'High', 'Technician 1', null)

  // Current rentals (one overdue)
  run('createRental', { customerId: cus(2), itemId: itm('EQ-GEN100'), qty: 1, days: 7 }, 11)
  run('createRental', { customerId: cus(0), itemId: itm('EQ-FL3'), qty: 3, days: 20 }, 9)
  run('createRental', { customerId: cus(1), itemId: itm('EQ-SCL'), qty: 2, days: 14 }, 5)
  run('createRental', { customerId: cus(3), itemId: itm('EQ-CMP'), qty: 2, days: 10 }, 2)
  run('createQuote', { customerId: cus(4), itemId: itm('EQ-TEL'), qty: 1, days: 12 }, 1)
  run('createQuote', { customerId: cus(2), itemId: itm('SP-BAT'), qty: 2 }, 0)

  return s
}
