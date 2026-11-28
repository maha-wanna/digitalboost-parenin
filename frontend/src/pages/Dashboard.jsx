import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, Banknote, GanttChartSquare, KeyRound, Receipt, ShoppingCart, Truck, Wrench } from 'lucide-react'
import { useStore } from '../store/AppStore.jsx'
import { alerts, kpis, monthlyRevenue, rentedQty } from '../store/selectors.js'
import { health, indicators } from '../store/simulator.js'
import { Badge, Card, Kpi, PageHeader } from '../components/ui.jsx'
import { COLORS, axis } from '../components/charts.js'
import { compact, date, money } from '../lib/format.js'
import { nameOf } from '../lib/options.js'
import { go } from '../lib/router.js'

const percent = (v) => (v === null ? '—' : `${v}%`)

export default function Dashboard() {
  const { erp, simulation } = useStore()
  const k = kpis(erp)
  const list = alerts(erp)
  const project = health(simulation)
  const p = indicators(simulation)
  const equipment = erp.items.filter((i) => i.type === 'equipment').map((i) => ({ name: i.name, Available: i.qty, Rented: rentedQty(erp, i.id) }))
  const count = (rows, statuses) => statuses.map((s) => ({ name: s, Count: rows.filter((r) => r.status === s).length }))
  const transactions = [
    ...erp.invoices.map((i) => ({ id: i.id, date: i.date, party: nameOf(erp.customers, i.customerId), type: `${i.source} invoice`, amount: i.total, status: i.status })),
    ...erp.bills.map((b) => ({ id: b.id, date: b.date, party: nameOf(erp.suppliers, b.supplierId), type: 'Supplier bill', amount: -b.total, status: b.status })),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 7)

  const statusChart = (data, color) => (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart data={data} layout="vertical" margin={{ left: 10 }}>
        <CartesianGrid horizontal={false} stroke={COLORS.grid} />
        <XAxis type="number" allowDecimals={false} {...axis} />
        <YAxis type="category" dataKey="name" width={115} {...axis} />
        <Tooltip />
        <Bar dataKey="Count" fill={color} radius={[0, 5, 5, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )

  return (
    <>
      <PageHeader title="Executive Dashboard" subtitle="Live figures calculated from the five ERP modules">
        <button className="btn primary" onClick={() => go('sales')}><KeyRound size={16} />Create a rental</button>
      </PageHeader>
      <button className={`project-strip ${project.Overall}`} onClick={() => go('simulator')}>
        <GanttChartSquare size={20} />
        <span><b>ERP implementation project</b> · week {simulation.week} · CPI {p.cpi.toFixed(2)} · SPI {p.spi.toFixed(2)} · forecast go-live week {Math.ceil(p.goLive)}</span>
        <Badge value={project.Overall} label={{ green: 'On track', amber: 'Needs attention', red: 'Off track' }[project.Overall]} />
      </button>
      <div className="kpis">
        <Kpi label="Net revenue invoiced" value={money(k.revenue)} note={`${money(k.revenue30)} in last 30 days`} icon={Receipt} onClick={() => go('finance')} />
        <Kpi label="Receivables" value={money(k.receivables)} note={`${money(k.collected)} collected`} icon={Banknote} tone="yellow" onClick={() => go('finance')} />
        <Kpi label="Active rental orders" value={k.activeRentals} note={`${k.rented} units out`} icon={KeyRound} onClick={() => go('sales')} />
        <Kpi label="Equipment availability" value={percent(k.utilisation === null ? null : 100 - k.utilisation)} note={`${k.available} of ${k.available + k.rented} units`} icon={Truck} tone="green" onClick={() => go('inventory')} />
        <Kpi label="Stock alerts" value={k.lowStock} note={`Parts value ${money(k.partsValue)}`} icon={AlertTriangle} tone="red" onClick={() => go('inventory')} />
        <Kpi label="Purchasing on time" value={percent(k.onTimeDelivery)} note={`${k.openPO} open purchases`} icon={ShoppingCart} onClick={() => go('purchasing')} />
        <Kpi label="Service on time" value={percent(k.onTimeService)} note={`${k.openTickets} open requests`} icon={Wrench} tone="yellow" onClick={() => go('service')} />
        <Kpi label="Supplier payables" value={money(k.payables)} note="Awaiting payment" icon={Banknote} tone="red" onClick={() => go('finance')} />
      </div>

      <div className="grid two-one">
        <Card title="Revenue trend" hint="Net invoiced per month by source (TND)">
          <ResponsiveContainer width="100%" height={290}>
            <BarChart data={monthlyRevenue(erp)}>
              <CartesianGrid vertical={false} stroke={COLORS.grid} />
              <XAxis dataKey="month" {...axis} />
              <YAxis tickFormatter={compact} width={42} {...axis} />
              <Tooltip formatter={(v) => money(v)} cursor={{ fill: '#fff6c2' }} />
              <Legend />
              <Bar dataKey="Rental" stackId="a" fill={COLORS.blue} />
              <Bar dataKey="Sale" stackId="a" fill={COLORS.navy} />
              <Bar dataKey="Service" stackId="a" fill={COLORS.yellow} radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Alerts" hint={`${list.length} item(s) need attention`}>
          <ul className="alert-list">
            {list.slice(0, 7).map((a, i) => (
              <li key={i}><button onClick={() => go(a.page)}><i className={a.level} />{a.text}</button></li>
            ))}
            {!list.length && <li className="empty">Nothing needs attention.</li>}
          </ul>
        </Card>
      </div>

      <div className="grid three">
        <Card title="Equipment availability" hint="Units by status">
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={equipment} layout="vertical" margin={{ left: 10 }}>
              <XAxis type="number" allowDecimals={false} {...axis} />
              <YAxis type="category" dataKey="name" width={125} {...axis} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Rented" stackId="a" fill={COLORS.blue} />
              <Bar dataKey="Available" stackId="a" fill={COLORS.yellow} radius={[0, 5, 5, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Purchasing pipeline" hint="Purchases by status">
          {statusChart(count(erp.purchases, ['Requested', 'Approved', 'Ordered', 'Received', 'Cancelled']), COLORS.navy)}
        </Card>
        <Card title="After-sales workload" hint="Service requests by status">
          {statusChart(count(erp.tickets, ['New', 'In progress', 'Waiting for parts', 'Completed']), COLORS.yellow)}
        </Card>
      </div>

      <div className="grid two-one">
        <Card title="Recent transactions">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Document</th><th>Date</th><th>Partner</th><th>Type</th><th className="num">Amount incl. VAT</th><th>Status</th></tr></thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}><td><b>{t.id}</b></td><td>{date(t.date)}</td><td>{t.party}</td><td>{t.type}</td><td className="num">{money(t.amount)}</td><td><Badge value={t.status} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Integration activity" hint="How one action flows across modules">
          <ul className="feed">
            {erp.events.slice(0, 8).map((e) => (
              <li key={e.id}><Badge value={e.module} /><span>{e.message}<small>{date(e.date)}</small></span></li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
