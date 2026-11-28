import { useState } from 'react'
import {
  ArrowRight, Boxes, CalendarRange, Check, ExternalLink, GanttChartSquare, KeyRound, LayoutDashboard, ShieldAlert, ShoppingCart, Users, Wallet, Wrench,
} from 'lucide-react'
import { useStore } from '../store/AppStore.jsx'
import { kpis, monthlyRevenue } from '../store/selectors.js'
import { PROJECT, USERS } from '../data/baseline.js'
import { Card, Tabs } from '../components/ui.jsx'
import { go } from '../lib/router.js'
import { money } from '../lib/format.js'

const open = (page) => { go(page); window.scrollTo(0, 0) }

const FLOWS = {
  rental: { label: 'Rental to cash', steps: [
    ['Sales', 'A customer requests equipment and a rental order is created.'],
    ['Inventory', 'Availability is checked and the stock is reduced.'],
    ['Finance', 'The matching invoice is generated with illustrative VAT.'],
    ['Management', 'Revenue, availability and active rentals update on the dashboard.'],
  ] },
  buy: { label: 'Purchase to pay', steps: [
    ['Inventory', 'A low-stock alert leads to a purchase request.'],
    ['Management', 'The request is approved.'],
    ['Purchasing', 'The order is sent and the goods are received into stock.'],
    ['Finance', 'A supplier bill is recorded and later marked as paid.'],
  ] },
  service: { label: 'Service to invoice', steps: [
    ['After-Sales', 'A service request is opened and assigned to a technician.'],
    ['Inventory', 'Spare parts are issued from stock.'],
    ['Purchasing', 'If a part is missing, a purchase request is raised automatically.'],
    ['Finance', 'Completing the work invoices labour and parts.'],
  ] },
}

export default function About() {
  const { erp, simulation } = useStore()
  const [flow, setFlow] = useState('rental')
  const k = kpis(erp)
  const months = monthlyRevenue(erp).map((m) => ({ month: m.month, total: m.Rental + m.Sale + m.Service }))
  const top = Math.max(1, ...months.map((m) => m.total))
  const features = [
    { id: 'dashboard', icon: LayoutDashboard, title: 'Executive Dashboard', text: 'One view of the business, calculated from the module records.', stat: money(k.revenue), unit: 'net revenue invoiced', points: ['Financial, rental, stock and service KPIs', 'Revenue trend and charts', 'Alerts and recent transactions'] },
    { id: 'sales', icon: KeyRound, title: 'Sales & Rental', text: 'From the customer request to the signed order.', stat: k.activeRentals, unit: 'active rental orders', points: ['Customers and quotations', 'Rental orders and spare-part sales', 'Live availability check before confirming'] },
    { id: 'inventory', icon: Boxes, title: 'Inventory & Warehouse', text: 'Shared visibility of equipment and spare parts.', stat: k.available, unit: 'equipment units available', points: ['Stock levels and movement history', 'Stock counts and adjustments', 'Replenishment when stock runs low'] },
    { id: 'purchasing', icon: ShoppingCart, title: 'Purchasing', text: 'Controlled replenishment with approval.', stat: k.openPO, unit: 'open purchases', points: ['Requests, approval and orders', 'Goods receipt updates stock', 'Supplier records and lead times'] },
    { id: 'service', icon: Wrench, title: 'After-Sales Services', text: 'Service requests linked to customers and parts.', stat: k.openTickets, unit: 'open service requests', points: ['Work orders, priorities and due dates', 'Spare parts from stock or purchase', 'Labour and parts invoicing'] },
    { id: 'finance', icon: Wallet, title: 'Finance & Accounting', text: 'Selected functions that connect operations to money.', stat: money(k.receivables), unit: 'receivables', points: ['Customer invoices and payments', 'Supplier bills and payables', 'CSV export for reporting tools'] },
    { id: 'simulator', icon: GanttChartSquare, title: 'Project Management Simulator', text: 'Lead the implementation and live with your decisions.', stat: `Week ${simulation.week}`, unit: `of ${PROJECT.weeks} + ${PROJECT.hypercare} hypercare`, points: ['Gantt chart, milestones, budget and resources', 'Risks, change requests and unexpected events', 'Earned value: CPI, SPI and forecasts'] },
  ]

  return (
    <>
      <section className="hero">
        <div>
          <span className="eyebrow">Academic Project Management prototype</span>
          <h1>One connected ERP pilot, from the first request to the <mark>management dashboard</mark></h1>
          <p>DigitalBoost PARENIN shows how an integrated ERP could connect five departments at a proposed pilot site, and lets you manage the project that would deliver it.</p>
          <ul>
            <li><CalendarRange size={20} />{PROJECT.weeks}-week implementation plus {PROJECT.hypercare} weeks of hypercare</li>
            <li><Wallet size={20} />{money(PROJECT.ceiling)} indicative budget ceiling</li>
            <li><Users size={20} />{PROJECT.users} assumed pilot users in {USERS.length - 1} departments and management</li>
          </ul>
          <div className="actions">
            <button className="btn primary big" onClick={() => open('dashboard')}>Explore the dashboard<ArrowRight size={17} /></button>
            <button className="btn outline big" onClick={() => open('simulator')}>Run the project simulator</button>
          </div>
        </div>
        <div className="showcase">
          <div className="window">
            <div className="window-bar"><i /><i /><i /><span>Proposed pilot: Base de Séjoumi, Tunis</span></div>
            <div className="counters">
              {[[erp.rentals.length, 'rental orders'], [erp.movements.length, 'stock movements'], [erp.invoices.length, 'invoices'], [simulation.decisions.length, 'project decisions']].map(([n, label]) => (
                <div key={label}><strong>{n}</strong><span>{label}</span></div>
              ))}
            </div>
            <div className="mini-chart" role="img" aria-label="Net revenue invoiced over the last six months (simulation data)">
              {months.map((m) => <div key={m.month}><b style={{ height: `${(m.total / top) * 100}%` }} title={money(m.total)} />{m.month}</div>)}
            </div>
            <p>Revenue by month · live from this prototype · simulation data</p>
          </div>
          <div className="ticket">
            {erp.events.slice(0, 4).reverse().map((e) => <p key={e.id}><b>{e.module.toLowerCase()}</b> · {e.message}</p>)}
          </div>
        </div>
      </section>

      <div className="grid two about-cols">
        <Card title="About PARENIN" hint="Publicly reported on the company website, consulted November 2026">
          <ul className="bullets">
            <li>Traces its origins to 1902 in Tunisia; part of the AMEN Group and named PARENIN since 1977.</li>
            <li>Sells, rents, maintains and repairs equipment for quarries, public works, construction, industry and agriculture.</li>
            <li>Brands presented include Caterpillar, SEM, Atlas Copco, John Deere, Grove, Sitech and Goodyear.</li>
            <li>The Séjoumi base (Route de la Mornaguia, km 5.5) is listed with machines, forklifts, energy solutions, rental and after-sales service.</li>
          </ul>
          <p className="sources">
            <a href="https://www.parenin.com.tn/qui-sommes-nous" target="_blank" rel="noreferrer">Who we are <ExternalLink size={12} /></a>
            <a href="http://www.parenin.com.tn/notre-resau" target="_blank" rel="noreferrer">Network <ExternalLink size={12} /></a>
          </p>
        </Card>
        <Card title="About the project" hint="Proposed baseline from the student team">
          <p><b>Vision.</b> A more integrated and efficient operational environment by connecting selected functions through a shared ERP system, improving information flow, management decisions and employee adoption.</p>
          <p><b>Objective.</b> Assess, configure and implement an ERP solution for one pilot site, supported by data migration, Power BI dashboards, selected workflow automation, training and a controlled deployment.</p>
          <p className="note">The project does not claim that PARENIN currently has specific operational problems. Site suitability, users, budget and schedule require validation. No ERP supplier is selected.</p>
        </Card>
      </div>

      <h2 className="section-title">What you can do here</h2>
      <div className="features">
        {features.map(({ id, icon: Icon, title, text, stat, unit, points }) => (
          <article key={id} className="feature">
            <div className="feature-art"><i><Icon size={26} /></i><strong>{stat}</strong><span>{unit}</span></div>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
              <ul>{points.map((x) => <li key={x}><Check size={14} />{x}</li>)}</ul>
              <button className="link" onClick={() => open(id)}>Open {title} <ArrowRight size={14} /></button>
            </div>
          </article>
        ))}
      </div>

      <h2 className="section-title">How the departments connect</h2>
      <Card>
        <Tabs value={flow} onChange={setFlow} tabs={Object.entries(FLOWS).map(([id, f]) => ({ id, label: f.label }))} />
        <ol className="journey">
          {FLOWS[flow].steps.map(([who, what], i) => <li key={what}><b>{i + 1}</b><strong>{who}</strong><span>{what}</span></li>)}
        </ol>
      </Card>

      <section className="disclaimer">
        <ShieldAlert size={22} />
        <p><b>Student project, not an official PARENIN website.</b> It is not affiliated with or endorsed by PARENIN. The PARENIN name and logo belong to their owner. All customers, suppliers, transactions and performance figures in the prototype are fictional. There is no real login, so never enter confidential information.</p>
      </section>
    </>
  )
}
