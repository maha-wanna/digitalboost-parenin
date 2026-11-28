import { useStore } from '../../store/AppStore.jsx'
import { qualityStatus } from '../../store/simulator.js'
import { Badge, Card } from '../../components/ui.jsx'

export default function Quality() {
  const { simulation: s } = useStore()
  const rows = qualityStatus(s)
  const ready = rows.every((q) => q.pass)
  return (
    <Card title="Quality acceptance criteria" hint="Targets from the baseline. Results are simulated."
      action={<Badge value={ready ? 'Pass' : 'Fail'} label={ready ? 'Go-live criteria met' : `${rows.filter((q) => !q.pass).length} criteria failing`} />}>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Measure</th><th className="num">Target</th><th className="num">Simulated result</th><th>Evidence</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((q) => (
              <tr key={q.id}>
                <td>{q.name}</td>
                <td className="num">{q.lowerIsBetter ? '' : '≥ '}{q.target}{q.unit}</td>
                <td className="num"><b>{q.value}{q.unit}</b></td>
                <td>{q.isMeasured ? 'Measured' : `Forecast until week ${q.measured}`}</td>
                <td><Badge value={q.pass ? 'Pass' : 'Fail'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">Go-live should occur only when critical tests pass, no critical defect remains, migration checks are accepted, users are trained and process owners approve. Dashboard reporting in the real project is planned with Power BI; ERP tables here can be exported to CSV.</p>
    </Card>
  )
}
