import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStore } from '../../store/AppStore.jsx'
import { cumulative, indicators, phaseIndex, setAllocation } from '../../store/simulator.js'
import { BUDGET, PHASES, PROJECT, ROLES_LOAD, USERS } from '../../data/baseline.js'
import { Card } from '../../components/ui.jsx'
import { COLORS, axis } from '../../components/charts.js'
import { money } from '../../lib/format.js'

export default function Resources() {
  const { simulation: s, sim } = useStore()
  const k = indicators(s)
  const current = phaseIndex(s)
  const planned = (b) => {
    const share = Math.max(0, Math.min(1, (s.week - b.from + 1) / (b.to - b.from + 1)))
    return b.amount * share
  }
  const subtotal = BUDGET.reduce((t, b) => t + b.amount, 0)
  return (
    <>
      <div className="grid two-one">
        <Card title="Budget baseline" hint="Approved planning estimate; time-phasing is a simulator assumption">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Cost category</th><th className="num">Budget</th><th>Planned weeks</th><th className="num">Planned to date</th></tr></thead>
              <tbody>
                {BUDGET.map((b) => <tr key={b.name}><td>{b.name}</td><td className="num">{money(b.amount)}</td><td>{b.from}–{b.to}</td><td className="num">{money(planned(b))}</td></tr>)}
                <tr className="total"><td>Subtotal before contingency</td><td className="num">{money(subtotal)}</td><td /><td className="num">{money(cumulative(s.plan, s.week))}</td></tr>
                {Math.round(k.bac) !== subtotal && <tr><td>Cost baseline after approved changes</td><td className="num">{money(k.bac)}</td><td /><td /></tr>}
                <tr><td>Contingency reserve</td><td className="num">{money(PROJECT.contingency)}</td><td>Covers overruns</td><td className="num">{money(k.contingencyUsed)} used</td></tr>
                <tr className="total"><td>Budget ceiling</td><td className="num">{money(subtotal + PROJECT.contingency)}</td><td /><td className="num">{money(k.ac)} actual</td></tr>
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Pilot users" hint="25 assumed users">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={USERS} layout="vertical">
              <CartesianGrid horizontal={false} stroke={COLORS.grid} />
              <XAxis type="number" allowDecimals={false} {...axis} />
              <YAxis type="category" dataKey="name" width={135} {...axis} />
              <Tooltip />
              <Bar dataKey="users" name="Users" fill={COLORS.blue} radius={[0, 5, 5, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
      <Card title="Resource allocation (%)" hint="Edit a cell. Below plan slows the phase; above plan costs extra and can recover lost time; above 100% harms quality.">
        <div className="table-wrap">
          <table className="matrix">
            <thead><tr><th>Role</th>{PHASES.map((p, i) => <th key={p.id} className={i === current ? 'now' : ''} title={p.name}>{p.name.split(' ')[0]}<small>W{p.start}</small></th>)}</tr></thead>
            <tbody>
              {ROLES_LOAD.map((r) => (
                <tr key={r.role}>
                  <td>{r.role}</td>
                  {s.allocation[r.role].map((v, i) => (
                    <td key={i} className={i === current ? 'now' : ''}>
                      <input type="number" min="0" max="150" step="10" value={v} aria-label={`${r.role}, ${PHASES[i].name}`}
                        className={v > 100 ? 'over' : v < r.load[i] ? 'under' : v > r.load[i] ? 'extra' : ''}
                        style={{ '--load': Math.min(v, 100) / 100 }} onChange={(e) => sim(setAllocation, r.role, i, e.target.value)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
