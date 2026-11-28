import { useState } from 'react'
import { AlertTriangle, Boxes, ClipboardCheck, PackageCheck, Plus, Truck } from 'lucide-react'
import { useStore } from '../store/AppStore.jsx'
import { OPEN_PO, kpis, rentedQty } from '../store/selectors.js'
import { ActionButton, Badge, Card, DataTable, FormModal, Kpi, PageHeader, Tabs } from '../components/ui.jsx'
import { date, money } from '../lib/format.js'
import { nameOf, opts } from '../lib/options.js'

const level = (i) => (i.qty === 0 ? 'Out of stock' : i.qty <= i.reorderPoint ? 'Low stock' : 'In stock')

export default function Inventory() {
  const { erp, act } = useStore()
  const [tab, setTab] = useState('part')
  const [form, setForm] = useState(null)
  const k = kpis(erp)
  const onOrder = (id) => erp.purchases.filter((p) => p.itemId === id && OPEN_PO.includes(p.status)).reduce((t, p) => t + p.qty, 0)
  const rows = erp.items.filter((i) => i.type === tab)

  const forms = {
    item: { title: 'Add inventory item', action: 'addItem', fields: [
      { name: 'sku', label: 'Reference' }, { name: 'name', label: 'Name' },
      { name: 'type', label: 'Type', type: 'select', options: [{ value: 'part', label: 'Spare part' }, { value: 'equipment', label: 'Rental equipment' }] },
      { name: 'category', label: 'Category', optional: true }, { name: 'qty', label: 'Opening quantity', type: 'number', min: 0, value: 0 },
      { name: 'reorderPoint', label: 'Reorder point', type: 'number', min: 0, value: 2 }, { name: 'reorderQty', label: 'Reorder quantity', type: 'number', min: 1, value: 5 },
      { name: 'unitCost', label: 'Unit cost (TND)', type: 'number', min: 0, step: 'any' }, { name: 'price', label: 'Sale price or daily rate (TND)', type: 'number', min: 0, step: 'any' },
    ] },
    count: { title: 'Stock count adjustment', action: 'adjustStock', fields: [
      { name: 'itemId', label: 'Item', type: 'select', full: true, options: opts(erp.items, (i) => `${i.name} — system: ${i.qty}`) },
      { name: 'counted', label: 'Counted quantity', type: 'number', min: 0 }, { name: 'reason', label: 'Reason' },
    ] },
  }
  const replenish = (i) => setForm({
    title: `Replenish ${i.name}`, action: 'createPurchase', submitLabel: 'Send request', extra: { itemId: i.id, origin: 'Low stock' }, fields: [
      { name: 'supplierId', label: 'Supplier', type: 'select', full: true, options: opts(erp.suppliers) },
      { name: 'qty', label: 'Quantity', type: 'number', min: 1, value: i.reorderQty },
      { name: 'unitCost', label: 'Unit cost (TND)', type: 'number', min: 0, step: 'any', value: i.unitCost },
    ],
  })
  const current = typeof form === 'string' ? forms[form] : form

  return (
    <>
      <PageHeader title="Inventory & Warehouse" subtitle="Equipment availability, spare-parts stock, movements and replenishment">
        <ActionButton action="adjustStock" variant="ghost" onClick={() => setForm('count')}><ClipboardCheck size={16} />Stock count</ActionButton>
        <ActionButton action="addItem" onClick={() => setForm('item')}><Plus size={16} />Add item</ActionButton>
      </PageHeader>
      <div className="kpis">
        <Kpi label="Equipment available" value={`${k.available} units`} note={`${k.rented} currently rented`} icon={PackageCheck} />
        <Kpi label="Fleet utilisation" value={`${k.utilisation ?? 0}%`} note="Rented ÷ (rented + available)" icon={Truck} tone="yellow" />
        <Kpi label="Spare-parts value" value={money(k.partsValue)} note="At unit cost" icon={Boxes} />
        <Kpi label="At or below reorder point" value={k.lowStock} note="Items needing attention" icon={AlertTriangle} tone="red" />
      </div>
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'part', label: 'Spare parts' }, { id: 'equipment', label: 'Rental equipment' }, { id: 'moves', label: 'Stock movements' }]} />
        {tab !== 'moves' ? (
          <DataTable key={tab} name={`stock-${tab}`} rows={rows} filter={level} pageSize={10} columns={[
            { key: 'sku', label: 'Reference' }, { key: 'name', label: 'Name' }, { key: 'category', label: 'Category' },
            { key: 'qty', label: 'Available', align: 'num' },
            ...(tab === 'equipment'
              ? [{ key: 'rented', label: 'Rented', align: 'num', value: (i) => rentedQty(erp, i.id) }]
              : [{ key: 'reorderPoint', label: 'Reorder at', align: 'num' }]),
            { key: 'order', label: 'On order', align: 'num', value: (i) => onOrder(i.id) },
            { key: 'price', label: tab === 'equipment' ? 'Daily rate' : 'Sale price', align: 'num', value: (i) => i.dailyRate || i.salePrice, render: (i) => money(i.dailyRate || i.salePrice) },
            { key: 'status', label: 'Status', value: level, render: (i) => <Badge value={level(i)} /> },
            { key: 'act', render: (i) => i.qty <= i.reorderPoint && !onOrder(i.id) && <ActionButton action="createPurchase" variant="small" onClick={() => replenish(i)}>Replenish</ActionButton> },
          ]} />
        ) : (
          <DataTable key="moves" name="stock-movements" rows={erp.movements} filter={(m) => (m.qty > 0 ? 'In' : 'Out')} pageSize={12} columns={[
            { key: 'date', label: 'Date', render: (m) => date(m.date) },
            { key: 'item', label: 'Item', value: (m) => nameOf(erp.items, m.itemId) },
            { key: 'reason', label: 'Reason' }, { key: 'ref', label: 'Reference' },
            { key: 'qty', label: 'Change', align: 'num', render: (m) => <b className={m.qty > 0 ? 'good' : 'bad'}>{m.qty > 0 ? '+' : ''}{m.qty}</b> },
            { key: 'balance', label: 'Balance', align: 'num' },
          ]} />
        )}
      </Card>
      {current && <FormModal {...current} onClose={() => setForm(null)} onSubmit={(v) => act(current.action, { ...v, ...current.extra })} />}
    </>
  )
}
