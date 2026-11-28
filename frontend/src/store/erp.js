// ERP business rules. Every action is validated here, then applied to a copy of the data,
// so a rejected action never leaves the data half-updated.
import { addDays, today } from '../lib/format.js'

export const VAT_RATE = 0.19 // Illustrative assumption - to be validated with a Tunisian accounting specialist

export const ROLES = ['Management', 'Sales & Rental', 'Inventory', 'Purchasing', 'After-Sales', 'Finance']

export const PERMISSIONS = {
  addCustomer: ['Sales & Rental', 'After-Sales'],
  createQuote: ['Sales & Rental'],
  convertQuote: ['Sales & Rental'],
  rejectQuote: ['Sales & Rental'],
  createRental: ['Sales & Rental'],
  returnRental: ['Sales & Rental', 'Inventory'],
  createSale: ['Sales & Rental'],
  addItem: ['Inventory'],
  adjustStock: ['Inventory'],
  addSupplier: ['Purchasing'],
  createPurchase: ['Purchasing', 'Inventory', 'After-Sales'],
  approvePurchase: [], // Management only
  orderPurchase: ['Purchasing'],
  receivePurchase: ['Purchasing', 'Inventory'],
  cancelPurchase: ['Purchasing'],
  createTicket: ['After-Sales', 'Sales & Rental'],
  startTicket: ['After-Sales'],
  issuePart: ['After-Sales', 'Inventory'],
  completeTicket: ['After-Sales'],
  recordPayment: ['Finance'],
  payBill: ['Finance'],
}

export const can = (role, action) => role === 'Management' || (PERMISSIONS[action] || []).includes(role)

function fail(message) {
  throw new Error(message)
}

function find(list, id, label) {
  return list.find((x) => x.id === id) || fail(`${label} not found.`)
}

function positiveInt(v, label) {
  const n = Number(v)
  if (!Number.isInteger(n) || n <= 0) fail(`${label} must be a whole number greater than zero.`)
  return n
}

function amount(v, label) {
  const n = Number(v)
  if (v === '' || !Number.isFinite(n) || n < 0) fail(`${label} must be zero or more.`)
  return n
}

function text(v, label) {
  const s = String(v ?? '').trim()
  if (!s) fail(`${label} is required.`)
  return s
}

const round = (n) => Math.round(n * 100) / 100

export function nextId(s, prefix) {
  s.seq[prefix] = (s.seq[prefix] || 0) + 1
  return `${prefix}-${String(s.seq[prefix]).padStart(4, '0')}`
}

function log(s, date, module, message) {
  s.events.unshift({ id: nextId(s, 'EV'), date, module, message })
  s.events = s.events.slice(0, 80)
}

function move(s, item, qty, reason, ref, date) {
  if (item.qty + qty < 0) fail(`Not enough stock for ${item.name}: ${item.qty} available.`)
  item.qty += qty
  s.movements.unshift({ id: nextId(s, 'MV'), date, itemId: item.id, qty, reason, ref, balance: item.qty })
}

function invoice(s, { customerId, source, sourceId, description, subtotal, date }) {
  const vat = round(subtotal * VAT_RATE)
  const inv = {
    id: nextId(s, 'INV'), customerId, source, sourceId, description, date,
    dueDate: addDays(date, 30), subtotal: round(subtotal), vat, total: round(subtotal + vat),
    status: 'Unpaid', paidDate: null,
  }
  s.invoices.unshift(inv)
  log(s, date, 'Finance', `Invoice ${inv.id} generated from ${sourceId}`)
  return inv
}

const ACTIONS = {
  addCustomer(s, p, date) {
    const name = text(p.name, 'Customer name')
    if (s.customers.some((c) => c.name.toLowerCase() === name.toLowerCase())) fail('This customer already exists.')
    const c = { id: nextId(s, 'CUS'), name, contact: String(p.contact || '').trim(), city: String(p.city || '').trim() }
    s.customers.push(c)
    log(s, date, 'Sales', `Customer ${c.name} created`)
    return `Customer ${c.name} added.`
  },

  createQuote(s, p, date) {
    find(s.customers, p.customerId, 'Customer')
    const item = find(s.items, p.itemId, 'Item')
    const kind = item.type === 'equipment' ? 'Rental' : 'Sale'
    const qty = positiveInt(p.qty, 'Quantity')
    const days = kind === 'Rental' ? positiveInt(p.days, 'Number of days') : 0
    const q = {
      id: nextId(s, 'QUO'), customerId: p.customerId, itemId: item.id, kind, qty, days, date,
      amount: round(kind === 'Rental' ? qty * days * item.dailyRate : qty * item.salePrice), status: 'Open',
    }
    s.quotes.unshift(q)
    log(s, date, 'Sales', `Quotation ${q.id} issued`)
    return `Quotation ${q.id} created. Stock is not reserved until it is converted.`
  },

  convertQuote(s, p, date) {
    const q = find(s.quotes, p.id, 'Quotation')
    if (q.status !== 'Open') fail('Only open quotations can be converted.')
    const data = { customerId: q.customerId, itemId: q.itemId, qty: q.qty, days: q.days, start: date }
    const message = ACTIONS[q.kind === 'Rental' ? 'createRental' : 'createSale'](s, { ...data, agreedAmount: q.amount }, date)
    q.status = 'Accepted'
    return message
  },

  rejectQuote(s, p) {
    const q = find(s.quotes, p.id, 'Quotation')
    if (q.status !== 'Open') fail('Only open quotations can be rejected.')
    q.status = 'Rejected'
    return `${q.id} marked as rejected.`
  },

  createRental(s, p, date) {
    const customer = find(s.customers, p.customerId, 'Customer')
    const item = find(s.items, p.itemId, 'Equipment')
    if (item.type !== 'equipment') fail('Only equipment can be rented.')
    const qty = positiveInt(p.qty, 'Quantity')
    const days = positiveInt(p.days, 'Number of days')
    if (qty > item.qty) fail(`Only ${item.qty} unit(s) of ${item.name} available.`)
    const start = p.start || date
    const subtotal = p.agreedAmount ?? qty * days * item.dailyRate
    const r = {
      id: nextId(s, 'RNT'), customerId: customer.id, itemId: item.id, qty, days, date,
      start, due: addDays(start, days), amount: round(subtotal), status: 'Active', returnedDate: null,
    }
    s.rentals.unshift(r)
    log(s, date, 'Sales', `Rental ${r.id} created for ${customer.name}`)
    move(s, item, -qty, 'Rental out', r.id, date)
    log(s, date, 'Inventory', `${item.name}: ${qty} unit(s) allocated, ${item.qty} left`)
    const inv = invoice(s, { customerId: customer.id, source: 'Rental', sourceId: r.id, description: `${qty} × ${item.name}, ${days} day(s)`, subtotal, date })
    r.invoiceId = inv.id
    return `${r.id} created · stock updated · invoice ${inv.id} generated.`
  },

  returnRental(s, p, date) {
    const r = find(s.rentals, p.id, 'Rental')
    if (r.status !== 'Active') fail('This rental is already closed.')
    const item = find(s.items, r.itemId, 'Equipment')
    move(s, item, r.qty, 'Rental return', r.id, date)
    r.status = 'Returned'
    r.returnedDate = date
    log(s, date, 'Inventory', `${r.id} returned, ${item.name} back in stock`)
    return `${r.id} returned. ${item.qty} unit(s) now available.`
  },

  createSale(s, p, date) {
    const customer = find(s.customers, p.customerId, 'Customer')
    const item = find(s.items, p.itemId, 'Part')
    if (item.type !== 'part') fail('Sales orders are for spare parts. Use a rental order for equipment.')
    const qty = positiveInt(p.qty, 'Quantity')
    if (qty > item.qty) fail(`Only ${item.qty} unit(s) of ${item.name} in stock.`)
    const subtotal = p.agreedAmount ?? qty * item.salePrice
    const o = { id: nextId(s, 'SO'), customerId: customer.id, itemId: item.id, qty, date, amount: round(subtotal), status: 'Delivered' }
    s.sales.unshift(o)
    log(s, date, 'Sales', `Sales order ${o.id} for ${customer.name}`)
    move(s, item, -qty, 'Sale', o.id, date)
    const inv = invoice(s, { customerId: customer.id, source: 'Sale', sourceId: o.id, description: `${qty} × ${item.name}`, subtotal, date })
    o.invoiceId = inv.id
    return `${o.id} delivered · stock updated · invoice ${inv.id} generated.`
  },

  addItem(s, p, date) {
    const sku = text(p.sku, 'Reference').toUpperCase()
    if (s.items.some((i) => i.sku === sku)) fail('This reference already exists.')
    const type = p.type === 'equipment' ? 'equipment' : 'part'
    const item = {
      id: nextId(s, 'ITM'), sku, name: text(p.name, 'Name'), type, category: String(p.category || '').trim() || 'General',
      qty: 0, reorderPoint: amount(p.reorderPoint, 'Reorder point'), reorderQty: positiveInt(p.reorderQty, 'Reorder quantity'),
      unitCost: amount(p.unitCost, 'Unit cost'), dailyRate: type === 'equipment' ? amount(p.price, 'Daily rate') : 0,
      salePrice: type === 'part' ? amount(p.price, 'Sale price') : 0,
    }
    s.items.push(item)
    const opening = amount(p.qty, 'Opening quantity')
    if (!Number.isInteger(opening)) fail('Opening quantity must be a whole number.')
    if (opening > 0) move(s, item, opening, 'Opening balance', item.id, date)
    log(s, date, 'Inventory', `Item ${item.sku} created`)
    return `${item.name} added to inventory.`
  },

  adjustStock(s, p, date) {
    const item = find(s.items, p.itemId, 'Item')
    const counted = Number(p.counted)
    if (p.counted === '' || !Number.isInteger(counted) || counted < 0) fail('Counted quantity must be a whole number, zero or more.')
    const diff = counted - item.qty
    if (diff === 0) fail('The counted quantity matches the system quantity.')
    const reason = text(p.reason, 'Reason')
    move(s, item, diff, `Count adjustment: ${reason}`, item.sku, date)
    log(s, date, 'Inventory', `${item.name} adjusted by ${diff > 0 ? '+' : ''}${diff}`)
    return `Stock of ${item.name} set to ${counted}.`
  },

  addSupplier(s, p, date) {
    const name = text(p.name, 'Supplier name')
    if (s.suppliers.some((c) => c.name.toLowerCase() === name.toLowerCase())) fail('This supplier already exists.')
    const sup = { id: nextId(s, 'SUP'), name, contact: String(p.contact || '').trim(), leadDays: positiveInt(p.leadDays, 'Lead time') }
    s.suppliers.push(sup)
    log(s, date, 'Purchasing', `Supplier ${sup.name} created`)
    return `Supplier ${sup.name} added.`
  },

  createPurchase(s, p, date) {
    const item = find(s.items, p.itemId, 'Item')
    const supplier = find(s.suppliers, p.supplierId, 'Supplier')
    const qty = positiveInt(p.qty, 'Quantity')
    const unitCost = amount(p.unitCost === undefined || p.unitCost === '' ? item.unitCost : p.unitCost, 'Unit cost')
    const po = {
      id: nextId(s, 'PO'), itemId: item.id, supplierId: supplier.id, qty, unitCost, total: round(qty * unitCost),
      date, expected: null, receivedDate: null, status: 'Requested', origin: p.origin || 'Manual',
    }
    s.purchases.unshift(po)
    log(s, date, 'Purchasing', `Purchase request ${po.id} for ${qty} × ${item.name}`)
    return `Purchase request ${po.id} submitted for approval.`
  },

  approvePurchase(s, p, date) {
    const po = find(s.purchases, p.id, 'Purchase order')
    if (po.status !== 'Requested') fail('Only requests can be approved.')
    po.status = 'Approved'
    log(s, date, 'Purchasing', `${po.id} approved`)
    return `${po.id} approved.`
  },

  orderPurchase(s, p, date) {
    const po = find(s.purchases, p.id, 'Purchase order')
    if (po.status !== 'Approved') fail('The request must be approved first.')
    const supplier = find(s.suppliers, po.supplierId, 'Supplier')
    po.status = 'Ordered'
    po.expected = addDays(date, supplier.leadDays)
    log(s, date, 'Purchasing', `${po.id} sent to ${supplier.name}`)
    return `${po.id} ordered. Expected ${po.expected}.`
  },

  receivePurchase(s, p, date) {
    const po = find(s.purchases, p.id, 'Purchase order')
    if (po.status !== 'Ordered') fail('Only ordered purchases can be received.')
    const item = find(s.items, po.itemId, 'Item')
    po.status = 'Received'
    po.receivedDate = date
    log(s, date, 'Purchasing', `${po.id} received`)
    move(s, item, po.qty, 'Purchase receipt', po.id, date)
    const bill = {
      id: nextId(s, 'BILL'), supplierId: po.supplierId, poId: po.id, date, dueDate: addDays(date, 30),
      subtotal: po.total, vat: round(po.total * VAT_RATE), total: round(po.total * (1 + VAT_RATE)), status: 'Unpaid', paidDate: null,
    }
    s.bills.unshift(bill)
    log(s, date, 'Finance', `Supplier bill ${bill.id} recorded from ${po.id}`)
    return `Goods received · stock +${po.qty} · payable ${bill.id} created.`
  },

  cancelPurchase(s, p, date) {
    const po = find(s.purchases, p.id, 'Purchase order')
    if (po.status === 'Received' || po.status === 'Cancelled') fail('This purchase can no longer be cancelled.')
    po.status = 'Cancelled'
    log(s, date, 'Purchasing', `${po.id} cancelled`)
    return `${po.id} cancelled.`
  },

  createTicket(s, p, date) {
    const customer = find(s.customers, p.customerId, 'Customer')
    const t = {
      id: nextId(s, 'SRV'), customerId: customer.id, subject: text(p.subject, 'Subject'),
      type: p.type || 'Repair', priority: p.priority || 'Medium', technician: text(p.technician, 'Technician'),
      date, due: p.due || addDays(date, p.priority === 'High' ? 2 : 5), status: 'New', parts: [],
      hours: 0, rate: 60, closedDate: null, invoiceId: null,
    }
    if (t.due < date) fail('The due date cannot be before the opening date.')
    s.tickets.unshift(t)
    log(s, date, 'After-Sales', `Service request ${t.id} opened for ${customer.name}`)
    return `Service request ${t.id} opened.`
  },

  startTicket(s, p, date) {
    const t = find(s.tickets, p.id, 'Service request')
    if (t.status !== 'New') fail('This request has already been started.')
    t.status = 'In progress'
    log(s, date, 'After-Sales', `${t.id} work started`)
    return `${t.id} is in progress.`
  },

  // Issues a part from stock. If stock is short, raises a purchase request and parks the ticket.
  issuePart(s, p, date) {
    const t = find(s.tickets, p.id, 'Service request')
    if (t.status === 'Completed') fail('This request is already completed.')
    const item = find(s.items, p.itemId, 'Part')
    if (item.type !== 'part') fail('Choose a spare part.')
    const qty = positiveInt(p.qty, 'Quantity')
    if (qty > item.qty) {
      const pending = s.purchases.find((o) => o.itemId === item.id && ['Requested', 'Approved', 'Ordered'].includes(o.status))
      let ref = pending?.id
      if (!pending) {
        const supplier = s.suppliers[0] || fail('Add a supplier before requesting parts.')
        ACTIONS.createPurchase(s, { itemId: item.id, supplierId: supplier.id, qty: Math.max(item.reorderQty, qty - item.qty), origin: t.id }, date)
        ref = s.purchases[0].id
      }
      t.status = 'Waiting for parts'
      t.waitingFor = { itemId: item.id, qty, poId: ref }
      log(s, date, 'After-Sales', `${t.id} waiting for ${item.name} (${ref})`)
      const enough = pending && item.qty + pending.qty >= qty
      return `Only ${item.qty} in stock. ${pending ? `Existing purchase ${ref} linked${enough ? '' : ' (it may not cover the full quantity)'}` : `Purchase request ${ref} raised`}.`
    }
    move(s, item, -qty, 'Service consumption', t.id, date)
    t.parts.push({ itemId: item.id, qty, price: item.salePrice })
    t.status = 'In progress'
    delete t.waitingFor
    log(s, date, 'Inventory', `${qty} × ${item.name} issued to ${t.id}`)
    return `${qty} × ${item.name} issued to ${t.id}.`
  },

  completeTicket(s, p, date) {
    const t = find(s.tickets, p.id, 'Service request')
    if (t.status === 'Completed') fail('This request is already completed.')
    if (t.status === 'New') fail('Start the work before completing it.')
    if (t.status === 'Waiting for parts') fail('Issue the missing parts before completing this request.')
    const hours = amount(p.hours, 'Labour hours')
    const billable = p.billable !== false
    const parts = t.parts.reduce((sum, x) => sum + x.qty * x.price, 0)
    const subtotal = hours * t.rate + parts
    if (billable && subtotal <= 0) fail('A billable request needs labour hours or parts.')
    t.hours = hours
    t.status = 'Completed'
    t.closedDate = date
    log(s, date, 'After-Sales', `${t.id} completed`)
    if (!billable) return `${t.id} completed with no charge.`
    const inv = invoice(s, { customerId: t.customerId, source: 'Service', sourceId: t.id, description: `${t.subject} (${hours} h + parts)`, subtotal, date })
    t.invoiceId = inv.id
    return `${t.id} completed · invoice ${inv.id} generated.`
  },

  recordPayment(s, p, date) {
    const inv = find(s.invoices, p.id, 'Invoice')
    if (inv.status === 'Paid') fail('This invoice is already paid.')
    inv.status = 'Paid'
    inv.paidDate = date
    log(s, date, 'Finance', `Payment received for ${inv.id}`)
    return `Payment recorded for ${inv.id}.`
  },

  payBill(s, p, date) {
    const bill = find(s.bills, p.id, 'Bill')
    if (bill.status === 'Paid') fail('This bill is already paid.')
    bill.status = 'Paid'
    bill.paidDate = date
    log(s, date, 'Finance', `Supplier bill ${bill.id} paid`)
    return `${bill.id} marked as paid.`
  },
}

export function emptyERP() {
  return {
    seq: {}, customers: [], suppliers: [], items: [], quotes: [], rentals: [], sales: [],
    purchases: [], tickets: [], invoices: [], bills: [], movements: [], events: [],
  }
}

export function runAction(state, name, payload = {}, date = today()) {
  if (!ACTIONS[name]) throw new Error(`Unknown action: ${name}`)
  const next = structuredClone(state)
  const message = ACTIONS[name](next, payload, date)
  return { state: next, message }
}
