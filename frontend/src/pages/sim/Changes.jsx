import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useStore } from '../../store/AppStore.jsx'
import { isFinished, reviewChange, submitChange } from '../../store/simulator.js'
import { Badge, Card, FormModal } from '../../components/ui.jsx'
import { money } from '../../lib/format.js'

export default function Changes() {
  const { simulation: s, sim } = useStore()
  const [adding, setAdding] = useState(false)
  return (
    <>
      <div className="flow">
        {['Submit with reason', 'Assess impacts', 'Review with PM', 'Sponsor decision', 'Update baseline & communicate'].map((t, i) => <span key={t}><b>{i + 1}</b>{t}</span>)}
      </div>
      <Card title="Change log" hint="Approved impacts are applied to cost, schedule and scope immediately"
        action={<button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} />Change request</button>}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Change</th><th className="num">Cost</th><th className="num">Delay (wk)</th><th className="num">Scope</th><th>Baseline check</th><th>Status</th><th /></tr></thead>
            <tbody>
              {s.changes.map((c) => (
                <tr key={c.id}>
                  <td><b>{c.id}</b><small>Week {c.week}</small></td>
                  <td className="wrap"><b>{c.title}</b><small>{c.reason}</small></td>
                  <td className="num">{money(c.cost)}</td><td className="num">{c.delay}</td><td className="num">{c.scope > 0 ? '+' : ''}{c.scope}%</td>
                  <td><Badge value={c.outOfScope ? 'Fail' : 'Pass'} label={c.outOfScope ? 'Out of scope' : 'Within scope'} /></td>
                  <td><Badge value={c.status} /></td>
                  <td>{c.status === 'Submitted' && (
                    <div className="row-actions">
                      <button className="btn small" disabled={c.outOfScope || isFinished(s)} onClick={() => sim(reviewChange, c.id, true)}>Sponsor approves</button>
                      <button className="btn small quiet" onClick={() => sim(reviewChange, c.id, false)}>Reject</button>
                    </div>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {adding && (
        <FormModal title="New change request" submitLabel="Submit" onClose={() => setAdding(false)} onSubmit={(v) => sim(submitChange, v)} fields={[
          { name: 'title', label: 'Change', full: true }, { name: 'reason', label: 'Reason and expected benefit', full: true },
          { name: 'cost', label: 'Cost impact (TND)', type: 'number', min: 0, value: 0 },
          { name: 'delay', label: 'Schedule impact (weeks)', type: 'number', min: 0, step: 0.25, value: 0 },
          { name: 'scope', label: 'Scope impact (%)', type: 'number', value: 0 },
          { name: 'outOfScope', label: 'Touches an excluded item', type: 'checkbox' },
        ]} />
      )}
    </>
  )
}
