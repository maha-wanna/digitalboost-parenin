import { useStore } from '../../store/AppStore.jsx'
import { setScore, weightedScore } from '../../store/simulator.js'
import { CANDIDATES, CRITERIA } from '../../data/baseline.js'
import { Card } from '../../components/ui.jsx'

export default function Procurement() {
  const { simulation: s, sim } = useStore()
  return (
    <Card title="Weighted supplier evaluation" hint="Practice tool: score each candidate from 1 (weak) to 5 (strong)">
      <p className="note warn">No ERP supplier is selected. All candidates start with the same neutral score. Scores you enter are classroom exercises, not product assessments.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Criterion</th><th className="num">Weight</th>{CANDIDATES.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {CRITERIA.map((k) => (
              <tr key={k.id}>
                <td>{k.name}</td><td className="num">{k.weight}%</td>
                {CANDIDATES.map((c) => (
                  <td key={c}>
                    <select value={s.scores[c][k.id]} aria-label={`${c}: ${k.name}`} onChange={(e) => sim(setScore, c, k.id, e.target.value)}>
                      {[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
                    </select>
                  </td>
                ))}
              </tr>
            ))}
            <tr className="total"><td>Weighted score (out of 5)</td><td className="num">100%</td>{CANDIDATES.map((c) => <td key={c}>{weightedScore(s.scores[c]).toFixed(2)}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <h3>Process and contract controls</h3>
      <ul className="bullets">
        <li>Define requirements, issue an RFP/RFQ and invite qualified providers.</li>
        <li>Score written proposals, hold demonstrations, document results and obtain management approval.</li>
        <li>Contract scope, deliverables, acceptance criteria, support, confidentiality and change procedures.</li>
        <li>Link payments to accepted deliverables and monitor supplier performance.</li>
      </ul>
    </Card>
  )
}
