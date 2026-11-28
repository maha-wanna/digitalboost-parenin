import { useState } from 'react'
import { AlarmClock, Banknote, HandCoins, Printer, Receipt } from 'lucide-react'
import { useStore } from '../store/AppStore.jsx'
import { VAT_RATE } from '../store/erp.js'
import { kpis } from '../store/selectors.js'
import { ActionButton, Badge, Card, DataTable, Kpi, Modal, PageHeader, Tabs } from '../components/ui.jsx'
import { date, money, today } from '../lib/format.js'
import { nameOf } from '../lib/options.js'

const state = (d) => (d.status === 'Unpaid' && d.dueDate < today() ? 'Overdue' : d.status)
const exact = (n) => `${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TND`

export default function Finance() {
  const { erp, act } = useStore()
  const [tab, setTab] = useState('invoices')
  const [view, setView] = useState(null)
  const k = kpis(erp)
  const customer = (i) => nameOf(erp.customers, i.customerId)
  const common = [
    { key: 'date', label: 'Date', render: (d) => date(d.date) },
    { key: 'dueDate', label: 'Due', render: (d) => date(d.dueDate) },
    { key: 'subtotal', label: 'Net', align: 'num', render: (d) => exact(d.subtotal) },
    { key: 'total', label: 'Total incl. VAT', align: 'num', render: (d) => <b>{exact(d.total)}</b> },
    { key: 'status', label: 'Status', value: state, render: (d) => <Badge value={state(d)} /> },
  ]
  return (
    <>
      <PageHeader title="Finance & Accounting" subtitle="Selected functions: invoicing, receivables and payables" />
      <p className="note">VAT of {VAT_RATE * 100}% is an illustrative assumption. Tunisian accounting, tax and invoicing requirements must be validated with qualified specialists.</p>
      <div className="kpis">
        <Kpi label="Net revenue invoiced" value={money(k.revenue)} note={`${money(k.revenue30)} in the last 30 days`} icon={Receipt} />
        <Kpi label="Cash collected" value={money(k.collected)} note="Paid invoices incl. VAT" icon={Banknote} tone="green" />
        <Kpi label="Receivables" value={money(k.receivables)} note={`${money(k.overdueReceivables)} overdue`} icon={AlarmClock} tone="yellow" />
        <Kpi label="Supplier payables" value={money(k.payables)} note="Unpaid supplier bills" icon={HandCoins} tone="red" />
      </div>
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'invoices', label: 'Customer invoices' }, { id: 'bills', label: 'Supplier bills' }]} />
        {tab === 'invoices' ? (
          <DataTable key="i" name="invoices" rows={erp.invoices} filter={state} pageSize={10} columns={[
            { key: 'id', label: 'Invoice', render: (i) => <button className="link" onClick={() => setView(i)}>{i.id}</button> },
            { key: 'customer', label: 'Customer', value: customer },
            { key: 'source', label: 'Source', render: (i) => <>{i.source}<small>{i.sourceId}</small></> },
            ...common,
            { key: 'act', render: (i) => i.status === 'Unpaid' && <ActionButton action="recordPayment" variant="small" onClick={() => act('recordPayment', { id: i.id })}>Record payment</ActionButton> },
          ]} />
        ) : (
          <DataTable key="b" name="supplier-bills" rows={erp.bills} filter={state} pageSize={10} columns={[
            { key: 'id', label: 'Bill' }, { key: 'supplier', label: 'Supplier', value: (b) => nameOf(erp.suppliers, b.supplierId) },
            { key: 'poId', label: 'Purchase order' }, ...common,
            { key: 'act', render: (b) => b.status === 'Unpaid' && <ActionButton action="payBill" variant="small" onClick={() => act('payBill', { id: b.id })}>Mark paid</ActionButton> },
          ]} />
        )}
      </Card>
      {view && (
        <Modal title={`Invoice ${view.id}`} onClose={() => setView(null)} wide>
          <div className="invoice">
            <div className="watermark">SIMULATION · NOT A REAL INVOICE</div>
            <div className="invoice-top">
              <div><b>DigitalBoost PARENIN prototype</b><small>Illustrative academic document</small></div>
              <div><small>Billed to</small><b>{customer(view)}</b></div>
              <div><small>Date / due</small><b>{date(view.date)} / {date(view.dueDate)}</b></div>
            </div>
            <table>
              <tbody>
                <tr><td>{view.description}<small>{view.source} · {view.sourceId}</small></td><td className="num">{exact(view.subtotal)}</td></tr>
                <tr><td>VAT {VAT_RATE * 100}%</td><td className="num">{exact(view.vat)}</td></tr>
                <tr><td><b>Total</b></td><td className="num"><b>{exact(view.total)}</b></td></tr>
              </tbody>
            </table>
          </div>
          <div className="modal-foot"><button className="btn primary" onClick={() => window.print()}><Printer size={15} />Print</button></div>
        </Modal>
      )}
    </>
  )
}
