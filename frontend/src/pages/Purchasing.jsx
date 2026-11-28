import { useState } from 'react'
import { CheckCheck, Clock, Plus, ShoppingCart, Timer } from 'lucide-react'
import { useStore } from '../store/AppStore.jsx'
import { kpis } from '../store/selectors.js'
import { ActionButton, Badge, Card, DataTable, FormModal, Kpi, PageHeader, Tabs } from '../components/ui.jsx'
import { date, money, today } from '../lib/format.js'
import { nameOf, opts } from '../lib/options.js'

const NEXT = { Requested: ['approvePurchase', 'Approve'], Approved: ['orderPurchase', 'Send order'], Ordered: ['receivePurchase', 'Receive goods'] }
const state = (p) => (p.status === 'Ordered' && p.expected < today() ? 'Overdue' : p.status)

export default function Purchasing() {
  const { erp, act } = useStore()
  const [tab, setTab] = useState('orders')
  const [form, setForm] = useState(null)
  const k = kpis(erp)
  const forms = {
    po: { title: 'New purchase request', action: 'createPurchase', submitLabel: 'Submit request',
      preview: (v) => {
        const i = erp.items.find((x) => x.id === v.itemId)
        return i && <><span>In stock <b>{i.qty}</b></span><span>Suggested quantity <b>{i.reorderQty}</b></span><span>Net total <b>{money(i.unitCost * (Number(v.qty) || 0))}</b></span></>
      },
      fields: [
        { name: 'itemId', label: 'Item', type: 'select', full: true, options: opts(erp.items, (i) => `${i.name} — ${i.qty} in stock`) },
        { name: 'supplierId', label: 'Supplier', type: 'select', options: opts(erp.suppliers) },
        { name: 'qty', label: 'Quantity', type: 'number', min: 1, value: 10 },
      ] },
    supplier: { title: 'Add supplier', action: 'addSupplier', fields: [
      { name: 'name', label: 'Supplier name (fictional)', full: true }, { name: 'contact', label: 'Contact', optional: true },
      { name: 'leadDays', label: 'Lead time (days)', type: 'number', min: 1, value: 7 },
    ] },
  }

  return (
    <>
      <PageHeader title="Purchasing" subtitle="Requests, approval, purchase orders, goods receipt and suppliers">
        <ActionButton action="addSupplier" variant="ghost" onClick={() => setForm('supplier')}><Plus size={16} />Supplier</ActionButton>
        <ActionButton action="createPurchase" onClick={() => setForm('po')}><Plus size={16} />Purchase request</ActionButton>
      </PageHeader>
      <div className="flow">
        {['Request', 'Management approval', 'Order sent', 'Goods received', 'Stock & payable updated'].map((s, i) => <span key={s}><b>{i + 1}</b>{s}</span>)}
      </div>
      <div className="kpis">
        <Kpi label="Open purchases" value={k.openPO} note={`${money(k.openPOValue)} committed or requested`} icon={ShoppingCart} />
        <Kpi label="Awaiting approval" value={erp.purchases.filter((p) => p.status === 'Requested').length} note="Management role approves" icon={Clock} tone="yellow" />
        <Kpi label="On-time delivery" value={k.onTimeDelivery === null ? '—' : `${k.onTimeDelivery}%`} note="Received by the expected date" icon={Timer} />
        <Kpi label="Received" value={erp.purchases.filter((p) => p.status === 'Received').length} note="Completed purchases" icon={CheckCheck} tone="green" />
      </div>
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'orders', label: 'Purchase orders' }, { id: 'suppliers', label: 'Suppliers' }]} />
        {tab === 'orders' ? (
          <DataTable key="o" name="purchase-orders" rows={erp.purchases} filter={state} columns={[
            { key: 'id', label: 'PO' }, { key: 'item', label: 'Item', value: (p) => nameOf(erp.items, p.itemId) },
            { key: 'supplier', label: 'Supplier', value: (p) => nameOf(erp.suppliers, p.supplierId) },
            { key: 'qty', label: 'Qty', align: 'num' }, { key: 'total', label: 'Net total', align: 'num', render: (p) => money(p.total) },
            { key: 'origin', label: 'Origin' }, { key: 'expected', label: 'Expected', render: (p) => date(p.expected) },
            { key: 'status', label: 'Status', value: state, render: (p) => <Badge value={state(p)} /> },
            { key: 'act', render: (p) => NEXT[p.status] && (
              <div className="row-actions">
                <ActionButton action={NEXT[p.status][0]} variant="small" onClick={() => act(NEXT[p.status][0], { id: p.id })}>{NEXT[p.status][1]}</ActionButton>
                <ActionButton action="cancelPurchase" variant="small quiet" onClick={() => act('cancelPurchase', { id: p.id })}>Cancel</ActionButton>
              </div>
            ) },
          ]} />
        ) : (
          <DataTable key="s" name="suppliers" rows={erp.suppliers} columns={[
            { key: 'id', label: 'ID' }, { key: 'name', label: 'Supplier' }, { key: 'contact', label: 'Contact' },
            { key: 'leadDays', label: 'Lead time (days)', align: 'num' },
            { key: 'orders', label: 'Orders', align: 'num', value: (s) => erp.purchases.filter((p) => p.supplierId === s.id).length },
          ]} />
        )}
      </Card>
      {form && <FormModal {...forms[form]} onClose={() => setForm(null)} onSubmit={(v) => act(forms[form].action, v)} />}
    </>
  )
}
