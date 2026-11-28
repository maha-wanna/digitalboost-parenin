import { COMMUNICATIONS, PHASES, PROJECT, SCOPE_IN, SCOPE_OUT } from '../../data/baseline.js'
import { Card } from '../../components/ui.jsx'
import { money } from '../../lib/format.js'

export default function Baseline() {
  const facts = [
    ['Project type', PROJECT.type], ['Pilot location', PROJECT.site], ['Strategy', PROJECT.strategy],
    ['Duration', `${PROJECT.weeks} weeks + ${PROJECT.hypercare} weeks hypercare`], ['Budget ceiling', `${money(PROJECT.ceiling)} (indicative), including ${money(PROJECT.contingency)} contingency`],
    ['Pilot users', `${PROJECT.users} (planning assumption)`], ['ERP selection', 'Competitive evaluation; no supplier preselected'],
    ['Reporting', 'Power BI'], ['Hosting', 'Cloud preferred, subject to validation'],
  ]
  return (
    <>
      <p className="quote">“We are not proposing to digitize everything at PARENIN immediately. We are proposing a measurable, controlled and expandable ERP pilot at the Séjoumi base, connecting important operational functions and creating a foundation for future digital development.”</p>
      <div className="grid two">
        <Card title="Project snapshot" hint="Proposed academic baseline, requiring PARENIN validation">
          <dl>{facts.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        </Card>
        <Card title="Phases and outputs">
          <dl>{PHASES.map((p) => <div key={p.id}><dt>{p.name} · W{p.start}{p.end > p.start && `–${p.end}`}</dt><dd>{p.output}</dd></div>)}</dl>
        </Card>
        <Card title="In scope"><ul className="bullets">{SCOPE_IN.map((x) => <li key={x}>{x}</li>)}</ul></Card>
        <Card title="Out of scope"><ul className="bullets out">{SCOPE_OUT.map((x) => <li key={x}>{x}</li>)}</ul></Card>
      </div>
      <Card title="Communications matrix">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Stakeholder</th><th>Information</th><th>Frequency</th><th>Channel · owner</th></tr></thead>
            <tbody>{COMMUNICATIONS.map((r) => <tr key={r[0]}>{r.map((c) => <td key={c} className="wrap">{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
