import { useState } from 'react'
import {
  Bell, Boxes, CheckCircle2, ChevronDown, CloudOff, GanttChartSquare, Info, LayoutDashboard, Menu,
  RotateCcw, ShoppingCart, KeyRound, Wallet, Wrench, XCircle,
} from 'lucide-react'
import { useStore } from './store/AppStore.jsx'
import { ROLES } from './store/erp.js'
import { alerts, kpis } from './store/selectors.js'
import { go, useRoute } from './lib/router.js'
import { Badge, Modal } from './components/ui.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Sales from './pages/Sales.jsx'
import Inventory from './pages/Inventory.jsx'
import Purchasing from './pages/Purchasing.jsx'
import Service from './pages/Service.jsx'
import Finance from './pages/Finance.jsx'
import Simulator from './pages/Simulator.jsx'
import About from './pages/About.jsx'
import Logo from './components/Logo.jsx'

const NAV = [
  { group: 'Management', items: [['dashboard', 'Executive Dashboard', LayoutDashboard, Dashboard]] },
  { group: 'ERP modules', items: [
    ['sales', 'Sales & Rental', KeyRound, Sales], ['inventory', 'Inventory & Warehouse', Boxes, Inventory],
    ['purchasing', 'Purchasing', ShoppingCart, Purchasing], ['service', 'After-Sales', Wrench, Service],
    ['finance', 'Finance & Accounting', Wallet, Finance],
  ] },
  { group: 'Project management', items: [['simulator', 'Project Simulator', GanttChartSquare, Simulator]] },
  { group: 'Information', items: [['about', 'About', Info, About]] },
]
const PAGES = NAV.flatMap((g) => g.items)
const SYNC = {
  local: 'Saved in this browser', connecting: 'Connecting to server…', saving: 'Saving…',
  saved: 'Saved to server', offline: 'Server offline · retry',
}

export default function App() {
  const store = useStore()
  const route = useRoute()
  const [menu, setMenu] = useState(false)
  const [bell, setBell] = useState(false)
  const [drop, setDrop] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const page = PAGES.find((p) => p[0] === route) || PAGES.find((p) => p[0] === 'about')
  const Page = page[3]
  const list = alerts(store.erp)
  const open = (id) => { go(id); setMenu(false); setBell(false); setDrop(false); window.scrollTo(0, 0) }
  const counts = { service: kpis(store.erp).openTickets }

  const modules = NAV[1].items
  const inModules = modules.some((m) => m[0] === page[0])
  const link = ([id, label]) => (
    <button key={id} className={page[0] === id ? 'on' : ''} aria-current={page[0] === id ? 'page' : undefined} onClick={() => open(id)}>
      {label}{counts[id] > 0 && <em>{counts[id]}</em>}
    </button>
  )
  const closeAll = () => { setMenu(false); setDrop(false); setBell(false) }

  return (
    <div className="shell" onKeyDown={(e) => e.key === 'Escape' && closeAll()}>
      <div className="announce">
        <span><b>Illustrative academic simulation data.</b> Student project, not an official PARENIN website.</span>
        <button className={`sync ${store.sync}`} onClick={store.sync === 'offline' ? store.retry : undefined}>
          {store.sync === 'offline' ? <CloudOff size={13} /> : <CheckCircle2 size={13} />}<span>{SYNC[store.sync]}</span>
        </button>
      </div>
      {(menu || drop || bell) && <button className="scrim" onClick={closeAll} aria-label="Close menu" tabIndex={-1} />}
      <header className="site-header">
        <div className="bar">
          <button className="icon-btn only-small" onClick={() => { setMenu(!menu); setBell(false) }} aria-label="Menu" aria-expanded={menu}><Menu size={20} /></button>
          <button className="brand" onClick={() => open('about')} aria-label="DigitalBoost PARENIN home">
            <Logo />
            <span className="brand-name">DigitalBoost<small>ERP pilot</small></span>
          </button>
          <nav className={menu ? 'menu open' : 'menu'}>
            {link(['about', 'About'])}
            {link(['dashboard', 'Dashboard'])}
            <div className="dropdown">
              <button className={inModules ? 'on' : ''} aria-expanded={drop} onClick={() => { setDrop(!drop); setBell(false) }}>
                ERP modules<ChevronDown size={16} />
              </button>
              {drop && (
                <div className="dropdown-panel">
                  {modules.map(([id, label, Icon]) => (
                    <button key={id} className={page[0] === id ? 'on' : ''} onClick={() => open(id)}>
                      <Icon size={18} />{label}{counts[id] > 0 && <em>{counts[id]}</em>}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {link(['simulator', 'Project Simulator'])}
          </nav>
          <div className="top-actions">
            <label className="role">
              <span>Demo role</span>
              <select value={store.role} aria-label="Demo role" onChange={(e) => store.setRole(e.target.value)}>
                {ROLES.map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
            <button className="icon-btn reset" onClick={() => setConfirm(true)} aria-label="Reset demo data" title="Reset ERP demo data"><RotateCcw size={18} /></button>
            <button className="icon-btn bell" onClick={() => { setBell(!bell); setDrop(false); setMenu(false) }} aria-label={`Notifications: ${list.length}`} aria-expanded={bell}>
              <Bell size={19} />{list.length > 0 && <em>{list.length}</em>}
            </button>
          </div>
        </div>
        {inModules && <nav className="subnav" aria-label="ERP modules">{modules.map(link)}</nav>}
        {bell && (
          <div className="drop">
            <h4>Notifications</h4>
            {!list.length && <p className="empty">Nothing needs attention.</p>}
            {list.map((a, i) => (
              <button key={i} onClick={() => open(a.page)}>
                <Badge value={a.level === 'high' ? 'High' : a.level === 'medium' ? 'Medium' : 'Info'} />
                <span>{a.text}</span>
              </button>
            ))}
          </div>
        )}
      </header>
        <main>
          {store.sync === 'connecting' ? (
            <div className="loading"><div className="spinner" />Connecting to the server. A free server can take about a minute to wake up.</div>
          ) : <Page key={page[0]} />}
        </main>
      <footer>
        <div>
          <strong>DigitalBoost PARENIN</strong>
          <p>Student Project Management prototype, not an official PARENIN website. All customers, suppliers, transactions and figures are fictional. No ERP product has been selected.</p>
          <p>Proposed pilot: Base de Séjoumi, Tunis · 25 users · 5 departments</p>
        </div>
        {[['ERP modules', ['sales', 'inventory', 'purchasing', 'service', 'finance']], ['Explore', ['about', 'dashboard', 'simulator']]].map(([title, ids]) => (
          <div key={title}>
            <h4>{title}</h4>
            {ids.map((id) => <button key={id} onClick={() => open(id)}>{PAGES.find((x) => x[0] === id)[1]}</button>)}
          </div>
        ))}
      </footer>

      <div className="toasts" aria-live="polite">
        {store.toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === 'error' ? <XCircle size={18} /> : <CheckCircle2 size={18} />}<span>{t.message}</span>
          </div>
        ))}
      </div>
      {confirm && (
        <Modal title="Reset ERP demo data?" onClose={() => setConfirm(false)}>
          <p>All ERP records you created will be replaced by the original fictional data. The project simulation is not affected.</p>
          <div className="modal-foot">
            <button className="btn ghost" onClick={() => setConfirm(false)}>Cancel</button>
            <button className="btn danger" onClick={() => { store.resetERP(); setConfirm(false) }}>Reset data</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
