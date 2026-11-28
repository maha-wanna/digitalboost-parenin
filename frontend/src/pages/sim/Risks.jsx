import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useStore } from '../../store/AppStore.jsx'
import { addRisk, respondToRisk, updateRisk } from '../../store/simulator.js'
import { Badge, Card, FormModal } from '../../components/ui.jsx'
import { money } from '../../lib/format.js'

const LEVELS = ['Low', 'Medium', 'High']
const zone = (score) => (score >= 6 ? 'red' : score >= 3 ? 'amber' : 'green')
const levelOptions = LEVELS.map((label, i) => ({ label, value: i + 1 }))

export default function Risks() {
  const { simulation: s, sim } = useStore()
  const [cell, setCell] = useState(null)
  const [adding, setAdding] = useState(false)
  const rows = s.risks.filter((r) => !cell || (r.p === cell[0] && r.i === cell[1])).sort((a, b) => b.p * b.i - a.p * a.i)
  const select = (r, field) => (
    <select value={r[field]} aria-label={`${r.id} ${field === 'p' ? 'probability' : 'impact'}`} onChange={(e) => sim(updateRisk, r.id, { [field]: Number(e.target.value) })}>
      {levelOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
  return (
    <>
      <div className="grid one-two">
        <Card title="Risk heatmap" hint="Click a cell to filter the register">
          <div className="heat">
            {[3, 2, 1].map((p) => (
              <div key={p} className="heat-row">
                <span>{LEVELS[p - 1]}</span>
                {[1, 2, 3].map((i) => {
                  const here = s.risks.filter((r) => r.p === p && r.i === i && r.status !== 'Closed')
                  const on = cell && cell[0] === p && cell[1] === i
                  return (
                    <button key={i} className={`${zone(p * i)} ${on ? 'on' : ''}`} aria-label={`Probability ${LEVELS[p - 1]}, impact ${LEVELS[i - 1]}: ${here.length} risks`}
                      onClick={() => setCell(on ? null : [p, i])}>{here.map((r) => r.id).join(' ')}</button>
                  )
                })}
              </div>
            ))}
            <div className="heat-row axis"><span />{LEVELS.map((l) => <span key={l}>{l}</span>)}</div>
            <p><b>Vertical:</b> probability · <b>Horizontal:</b> impact</p>
          </div>
        </Card>
        <Card title="How to use risks">
          <p>Fund a response <b>before</b> an event happens. A prepared risk halves the harmful cost, delay and quality impact of its event, and its probability drops one level. The cost comes from contingency.</p>
          <p className="note">Initial ratings and responses come from the project baseline. Response costs are simulator assumptions. Residual risks threatening a major objective must be escalated to the sponsor.</p>
          <button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} />Register a risk</button>
        </Card>
      </div>
      <Card title="Risk register" action={cell && <button className="btn ghost" onClick={() => setCell(null)}>Show all</button>}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Risk and response</th><th>Owner</th><th>Probability</th><th>Impact</th><th>Score</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.id}</b></td><td className="wrap"><b>{r.name}</b><small>{r.response}</small></td><td>{r.owner}</td>
                  <td>{select(r, 'p')}</td><td>{select(r, 'i')}</td>
                  <td><Badge value={zone(r.p * r.i)} label={r.p * r.i} /></td>
                  <td><Badge value={r.status} /></td>
                  <td>
                    <div className="row-actions">
                      {r.status === 'Open' && <button className="btn small" onClick={() => sim(respondToRisk, r.id)}>Fund response · {money(r.responseCost)}</button>}
                      <button className="btn small quiet" onClick={() => sim(updateRisk, r.id, { status: r.status === 'Closed' ? 'Open' : 'Closed' })}>{r.status === 'Closed' ? 'Reopen' : 'Close'}</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan="8" className="empty">No risks in this cell.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      {adding && (
        <FormModal title="Register a new risk" onClose={() => setAdding(false)} onSubmit={(v) => sim(addRisk, v)} fields={[
          { name: 'name', label: 'Risk', full: true }, { name: 'response', label: 'Planned response', full: true, optional: true },
          { name: 'p', label: 'Probability', type: 'select', options: levelOptions, value: 2 },
          { name: 'i', label: 'Impact', type: 'select', options: levelOptions, value: 2 },
          { name: 'owner', label: 'Owner', optional: true },
        ]} />
      )}
    </>
  )
}
