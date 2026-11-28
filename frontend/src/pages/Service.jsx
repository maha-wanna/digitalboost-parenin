import { useState } from 'react'
import { CheckCheck, Hourglass, Plus, Timer, Wrench } from 'lucide-react'
import { useStore } from '../store/AppStore.jsx'
import { kpis } from '../store/selectors.js'
import { ActionButton, Badge, Card, DataTable, FormModal, Kpi, PageHeader } from '../components/ui.jsx'
import { date, money, today } from '../lib/format.js'
import { nameOf, opts, simple } from '../lib/options.js'

const state = (t) => (t.status !== 'Completed' && t.due < today() ? 'Overdue' : t.status)

export default function Service() {
  const { erp, act } = useStore()
  const [form, setForm] = useState(null)
  const k = kpis(erp)
  const parts = erp.items.filter((i) => i.type === 'part')
  const used = (t) => t.parts.map((p) => `${p.qty} × ${nameOf(erp.items, p.itemId)}`).join(', ')

  const create = { title: 'New service request', action: 'createTicket', submitLabel: 'Open request', fields: [
    { name: 'customerId', label: 'Customer', type: 'select', options: opts(erp.customers), full: true },
    { name: 'subject', label: 'Problem or work required', full: true },
    { name: 'type', label: 'Type', type: 'select', options: simple(['Repair', 'Maintenance', 'Inspection']) },
    { name: 'priority', label: 'Priority', type: 'select', options: simple(['Medium', 'High', 'Low']) },
    { name: 'technician', label: 'Technician', type: 'select', options: simple(['Technician 1', 'Technician 2', 'Technician 3']) },
    { name: 'due', label: 'Due date (optional)', type: 'date', optional: true },
  ] }
  const issue = (t) => setForm({
    title: `Spare part for ${t.id}`, action: 'issuePart', submitLabel: 'Request part', extra: { id: t.id },
    preview: (v) => {
      const i = erp.items.find((x) => x.id === v.itemId)
      return i && <span>{Number(v.qty) > i.qty ? <b className="bad">Not enough stock: a purchase request will be raised</b> : <b className="good">Available: will be issued from stock</b>}</span>
    },
    fields: [
      { name: 'itemId', label: 'Spare part', type: 'select', full: true, value: t.waitingFor?.itemId, options: opts(parts, (i) => `${i.name} — ${i.qty} in stock`) },
      { name: 'qty', label: 'Quantity', type: 'number', min: 1, value: t.waitingFor?.qty ?? 1 },
    ],
  })
  const complete = (t) => setForm({
    title: `Complete ${t.id}`, action: 'completeTicket', submitLabel: 'Complete request', extra: { id: t.id },
    preview: (v) => {
      const net = (Number(v.hours) || 0) * t.rate + t.parts.reduce((s, p) => s + p.qty * p.price, 0)
      return <><span>Labour rate <b>{money(t.rate)}/h</b></span><span>Parts <b>{used(t) || 'none'}</b></span><span>Net invoice <b>{v.billable ? money(net) : 'No charge'}</b></span></>
    },
    fields: [
      { name: 'hours', label: 'Labour hours', type: 'number', min: 0, step: 'any', value: 2 },
      { name: 'billable', label: 'Invoice the customer', type: 'checkbox', value: true },
    ],
  })

  return (
    <>
      <PageHeader title="After-Sales Services" subtitle="Service requests, work orders and spare-parts requirements">
        <ActionButton action="createTicket" onClick={() => setForm(create)}><Plus size={16} />Service request</ActionButton>
      </PageHeader>
      <div className="flow">
        {['Request', 'Work started', 'Parts from stock or purchase', 'Completed', 'Invoice generated'].map((s, i) => <span key={s}><b>{i + 1}</b>{s}</span>)}
      </div>
      <div className="kpis">
        <Kpi label="Open requests" value={k.openTickets} note="Not yet completed" icon={Wrench} />
        <Kpi label="Waiting for parts" value={erp.tickets.filter((t) => t.status === 'Waiting for parts').length} note="Linked to purchasing" icon={Hourglass} tone="yellow" />
        <Kpi label="Completed on time" value={k.onTimeService === null ? '—' : `${k.onTimeService}%`} note="Closed by the due date" icon={Timer} />
        <Kpi label="Completed" value={erp.tickets.filter((t) => t.status === 'Completed').length} note="All time" icon={CheckCheck} tone="green" />
      </div>
      <Card title="Work orders">
        <DataTable name="service-requests" rows={erp.tickets} filter={state} columns={[
          { key: 'id', label: 'Request' }, { key: 'customer', label: 'Customer', value: (t) => nameOf(erp.customers, t.customerId) },
          { key: 'subject', label: 'Work', render: (t) => <><b>{t.subject}</b><small>{t.type}{used(t) && ` · ${used(t)}`}{t.waitingFor && ` · awaiting ${t.waitingFor.poId}`}</small></> },
          { key: 'priority', label: 'Priority', render: (t) => <Badge value={t.priority} /> },
          { key: 'technician', label: 'Technician' }, { key: 'due', label: 'Due', render: (t) => date(t.due) },
          { key: 'status', label: 'Status', value: state, render: (t) => <Badge value={state(t)} /> },
          { key: 'act', render: (t) => t.status === 'Completed' ? <small>{t.invoiceId || 'No charge'}</small> : (
            <div className="row-actions">
              {t.status === 'New' && <ActionButton action="startTicket" variant="small" onClick={() => act('startTicket', { id: t.id })}>Start</ActionButton>}
              <ActionButton action="issuePart" variant="small quiet" onClick={() => issue(t)}>Parts</ActionButton>
              {t.status === 'In progress' && <ActionButton action="completeTicket" variant="small" onClick={() => complete(t)}>Complete</ActionButton>}
            </div>
          ) },
        ]} />
      </Card>
      {form && <FormModal {...form} onClose={() => setForm(null)} onSubmit={(v) => act(form.action, { ...v, ...form.extra })} />}
    </>
  )
}
