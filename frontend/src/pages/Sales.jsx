import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useStore } from '../store/AppStore.jsx'
import { VAT_RATE } from '../store/erp.js'
import { ActionButton, Badge, Card, DataTable, FormModal, PageHeader, Tabs } from '../components/ui.jsx'
import { addDays, date, money, today } from '../lib/format.js'
import { nameOf, opts } from '../lib/options.js'

export default function Sales() {
  const { erp, act } = useStore()
  const [tab, setTab] = useState('rentals')
  const [form, setForm] = useState(null)
  const customer = (r) => nameOf(erp.customers, r.customerId)
  const item = (r) => nameOf(erp.items, r.itemId)
  const equipment = erp.items.filter((i) => i.type === 'equipment')
  const parts = erp.items.filter((i) => i.type === 'part')
  const state = (r) => (r.status === 'Active' && r.due < today() ? 'Overdue' : r.status)

  const customerField = { name: 'customerId', label: 'Customer', type: 'select', options: opts(erp.customers), full: true }
  const itemField = (list, label) => ({ name: 'itemId', label, type: 'select', full: true, options: opts(list, (i) => `${i.name} — ${i.qty} available`) })
  const qty = { name: 'qty', label: 'Quantity', type: 'number', min: 1, value: 1 }
  const totals = (v) => {
    const i = erp.items.find((x) => x.id === v.itemId)
    if (!i) return null
    const rental = i.type === 'equipment'
    const net = Math.max(0, Number(v.qty) || 0) * (rental ? (Number(v.days) || 0) * i.dailyRate : i.salePrice)
    return (
      <>
        <span>Availability <b className={Number(v.qty) > i.qty ? 'bad' : 'good'}>{Number(v.qty) > i.qty ? `Only ${i.qty}` : `${i.qty} in stock`}</b></span>
        <span>{rental ? 'Daily rate' : 'Unit price'} <b>{money(rental ? i.dailyRate : i.salePrice)}</b></span>
        <span>Net <b>{money(net)}</b></span>
        <span>With VAT {VAT_RATE * 100}% <b>{money(net * (1 + VAT_RATE))}</b></span>
        {rental && v.start && <span>Return due <b>{date(addDays(v.start, Number(v.days) || 0))}</b></span>}
      </>
    )
  }

  const forms = {
    rental: { title: 'New rental order', action: 'createRental', submitLabel: 'Create order & invoice', preview: totals, fields: [
      customerField, itemField(equipment, 'Equipment'), qty,
      { name: 'days', label: 'Days', type: 'number', min: 1, value: 7 }, { name: 'start', label: 'Start date', type: 'date', value: today() },
    ] },
    sale: { title: 'New sales order (spare parts)', action: 'createSale', submitLabel: 'Deliver & invoice', preview: totals, fields: [customerField, itemField(parts, 'Spare part'), qty] },
    quote: { title: 'New quotation', action: 'createQuote', preview: totals, fields: [
      customerField, itemField(erp.items, 'Equipment (rental) or part (sale)'), qty,
      { name: 'days', label: 'Rental days', type: 'number', min: 1, value: 7, when: (v) => equipment.some((e) => e.id === v.itemId) },
    ] },
    customer: { title: 'Add customer', action: 'addCustomer', fields: [
      { name: 'name', label: 'Company name (fictional)', full: true }, { name: 'contact', label: 'Contact', optional: true }, { name: 'city', label: 'City', optional: true },
    ] },
  }

  const base = [
    { key: 'id', label: 'Order' },
    { key: 'customer', label: 'Customer', value: customer },
    { key: 'item', label: 'Item', value: item },
    { key: 'qty', label: 'Qty', align: 'num' },
    { key: 'amount', label: 'Net amount', align: 'num', render: (r) => money(r.amount) },
  ]

  return (
    <>
      <PageHeader title="Sales & Rental" subtitle="Quotations, rental requests, sales orders and customers">
        <ActionButton action="addCustomer" variant="ghost" onClick={() => setForm('customer')}><Plus size={16} />Customer</ActionButton>
        <ActionButton action="createQuote" variant="ghost" onClick={() => setForm('quote')}><Plus size={16} />Quotation</ActionButton>
        <ActionButton action="createSale" variant="ghost" onClick={() => setForm('sale')}><Plus size={16} />Parts sale</ActionButton>
        <ActionButton action="createRental" onClick={() => setForm('rental')}><Plus size={16} />New rental</ActionButton>
      </PageHeader>
      <div className="flow">
        {['Rental order', 'Availability check', 'Stock updated', 'Invoice generated', 'Dashboard refreshed'].map((s, i) => <span key={s}><b>{i + 1}</b>{s}</span>)}
      </div>
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[
          { id: 'rentals', label: 'Rental orders', count: erp.rentals.filter((r) => r.status === 'Active').length },
          { id: 'sales', label: 'Sales orders' },
          { id: 'quotes', label: 'Quotations', count: erp.quotes.filter((q) => q.status === 'Open').length },
          { id: 'customers', label: 'Customers' },
        ]} />
        {tab === 'rentals' && <DataTable key="r" name="rental-orders" rows={erp.rentals} filter={state} columns={[
          ...base,
          { key: 'due', label: 'Return due', render: (r) => date(r.due) },
          { key: 'invoiceId', label: 'Invoice' },
          { key: 'status', label: 'Status', value: state, render: (r) => <Badge value={state(r)} /> },
          { key: 'act', render: (r) => r.status === 'Active' && <ActionButton action="returnRental" variant="small" onClick={() => act('returnRental', { id: r.id })}>Return</ActionButton> },
        ]} />}
        {tab === 'sales' && <DataTable key="s" name="sales-orders" rows={erp.sales} columns={[
          ...base,
          { key: 'date', label: 'Date', render: (r) => date(r.date) },
          { key: 'invoiceId', label: 'Invoice' },
          { key: 'status', label: 'Status', render: (r) => <Badge value={r.status} /> },
        ]} />}
        {tab === 'quotes' && <DataTable key="q" name="quotations" rows={erp.quotes} filter={(q) => q.status} columns={[
          ...base,
          { key: 'kind', label: 'Type' },
          { key: 'status', label: 'Status', render: (r) => <Badge value={r.status} /> },
          { key: 'act', render: (r) => r.status === 'Open' && (
            <div className="row-actions">
              <ActionButton action="convertQuote" variant="small" onClick={() => act('convertQuote', { id: r.id })}>Convert to order</ActionButton>
              <ActionButton action="rejectQuote" variant="small quiet" onClick={() => act('rejectQuote', { id: r.id })}>Reject</ActionButton>
            </div>
          ) },
        ]} />}
        {tab === 'customers' && <DataTable key="c" name="customers" rows={erp.customers} columns={[
          { key: 'id', label: 'ID' }, { key: 'name', label: 'Customer' }, { key: 'contact', label: 'Contact' }, { key: 'city', label: 'City' },
          { key: 'billed', label: 'Net invoiced', align: 'num', value: (c) => erp.invoices.filter((i) => i.customerId === c.id).reduce((t, i) => t + i.subtotal, 0),
            render: (c) => money(erp.invoices.filter((i) => i.customerId === c.id).reduce((t, i) => t + i.subtotal, 0)) },
        ]} />}
      </Card>
      {form && <FormModal {...forms[form]} onClose={() => setForm(null)} onSubmit={(v) => act(forms[form].action, v)} />}
    </>
  )
}
