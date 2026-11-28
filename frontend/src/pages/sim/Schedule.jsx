import { useStore } from '../../store/AppStore.jsx'
import { END, indicators, milestoneStatus } from '../../store/simulator.js'
import { PHASES } from '../../data/baseline.js'
import { Badge, Card } from '../../components/ui.jsx'

export default function Schedule() {
  const { simulation: s } = useStore()
  const delay = indicators(s).delay
  const total = Math.max(END, Math.ceil(END + delay))
  const pct = (w) => `${(w / total) * 100}%`
  const milestones = milestoneStatus(s)
  return (
    <>
      <Card title="Gantt chart" hint="Black: baseline · yellow: forecast or actual · red line: current week · diamonds: milestones">
        <div className="gantt-scroll">
          <div className="gantt">
            <div className="g-row g-head">
              <span>Phase</span>
              <div className="g-weeks">{Array.from({ length: total }, (_, i) => <em key={i}>{i + 1}</em>)}</div>
            </div>
            {PHASES.map((p, index) => {
              const done = Math.max(0, Math.min(1, (s.progress - p.start + 1) / (p.end - p.start + 1)))
              // Completed work keeps the week it was really reached; open work moves with the forecast
              const before = index ? PHASES[index - 1].end : 0
              const start = index ? s.milestones[before] ?? p.start - 1 + delay : 0
              const end = Math.max(start + 0.5, s.milestones[p.end] ?? p.end + delay)
              return (
                <div className="g-row" key={p.id}>
                  <span>{p.name}<small>W{p.start}{p.end > p.start && `–${p.end}`} · {Math.round(done * 100)}%</small></span>
                  <div className="g-track">
                    <i className="g-base" style={{ left: pct(p.start - 1), width: pct(p.end - p.start + 1) }} />
                    <i className="g-fore" style={{ left: pct(start), width: pct(Math.min(total, end) - start) }} />
                    {milestones.filter((m) => m.week === p.end).map((m) => (
                      <b key={m.week} className="g-ms" style={{ left: pct(m.forecast) }} title={`${m.name} · week ${m.forecast}`} />
                    ))}
                    {s.week > 0 && <u style={{ left: pct(s.week) }} />}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <p className="note">Critical path: requirements → supplier selection → configuration → data / integration → testing → go-live. A delay on this chain moves the go-live date.</p>
      </Card>
      <Card title="Milestones">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Milestone</th><th className="num">Baseline week</th><th className="num">Forecast / actual</th><th>Status</th></tr></thead>
            <tbody>
              {milestones.map((m) => (
                <tr key={m.week}><td>{m.name}</td><td className="num">{m.week}</td><td className="num">{m.forecast}</td><td><Badge value={m.status} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
