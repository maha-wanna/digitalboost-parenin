import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStore } from '../../store/AppStore.jsx'
import { END, cumulative, indicators, recover } from '../../store/simulator.js'
import { PROJECT } from '../../data/baseline.js'
import { Badge, Card, Kpi } from '../../components/ui.jsx'
import { COLORS, axis } from '../../components/charts.js'
import { compact, money } from '../../lib/format.js'

const tone = (v) => (v >= 0.95 ? 'green' : v >= 0.88 ? 'yellow' : 'red')

export default function Overview() {
  const { simulation: s, sim } = useStore()
  const k = indicators(s)
  const weeks = Math.max(END, s.week)
  const curve = Array.from({ length: weeks + 1 }, (_, w) => {
    const h = s.history.find((x) => x.week === w)
    return { week: w, PV: Math.round(cumulative(s.plan, Math.min(w, END))), EV: h?.ev, AC: h?.ac, CPI: h?.cpi, SPI: h?.spi }
  })
  const x = <XAxis dataKey="week" type="number" domain={[0, weeks]} tickCount={14} {...axis} />
  return (
    <>
      <div className="kpis">
        <Kpi label="CPI · cost performance" value={k.cpi.toFixed(2)} note={k.cpi >= 1 ? 'On or under budget (EV ÷ AC)' : 'Over budget (EV ÷ AC)'} tone={tone(k.cpi)} />
        <Kpi label="SPI · schedule performance" value={k.spi.toFixed(2)} note={`EV ÷ PV · time-based SPI(t) ${k.spiT.toFixed(2)}`} tone={tone(k.spi)} />
        <Kpi label="Estimate at completion" value={money(k.eac)} note={`VAC ${money(k.vac)} · if CPI persists ${money(k.eacCpi)}`} />
        <Kpi label="Contingency remaining" value={money(k.contingencyLeft)} note={`of ${money(PROJECT.contingency)} reserve`} />
        <Kpi label="Planned value (PV)" value={money(k.pv)} note={`Baseline (BAC) ${money(k.bac)}`} />
        <Kpi label="Earned value (EV)" value={money(k.ev)} note={`Schedule variance ${money(k.sv)}`} />
        <Kpi label="Actual cost (AC)" value={money(k.ac)} note={`Cost variance ${money(k.cv)}`} />
        <Kpi label="Forecast go-live" value={`Week ${Math.ceil(k.goLive - 1e-6)}`} note={k.delay ? `${k.delay} week(s) of delay` : 'On the baseline (week 24)'} />
      </div>
      <div className="grid two-one">
        <Card title="Earned value S-curve" hint="Cumulative TND by week">
          <ResponsiveContainer width="100%" height={310}>
            <LineChart data={curve}>
              <CartesianGrid vertical={false} stroke={COLORS.grid} />
              {x}
              <YAxis tickFormatter={compact} width={42} {...axis} />
              <Tooltip formatter={(v) => money(v)} labelFormatter={(w) => `Week ${w}`} />
              <Legend />
              <ReferenceLine y={PROJECT.ceiling} stroke={COLORS.red} strokeDasharray="4 4" label={{ value: 'Ceiling', fontSize: 11, position: 'insideTopLeft' }} />
              <Line dataKey="PV" stroke={COLORS.sky} strokeWidth={2.5} dot={false} />
              <Line dataKey="EV" stroke={COLORS.blue} strokeWidth={2.5} dot={false} connectNulls />
              <Line dataKey="AC" stroke={COLORS.yellow} strokeWidth={2.5} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Performance indices" hint="1.00 means on plan">
          <ResponsiveContainer width="100%" height={310}>
            <LineChart data={curve}>
              <CartesianGrid vertical={false} stroke={COLORS.grid} />
              {x}
              <YAxis domain={[(min) => Math.min(0.6, min), (max) => Math.max(1.2, max)]} tickFormatter={(v) => v.toFixed(1)} width={32} {...axis} />
              <Tooltip labelFormatter={(w) => `Week ${w}`} />
              <Legend />
              <ReferenceLine y={1} stroke={COLORS.navy} strokeDasharray="4 4" />
              <Line dataKey="CPI" stroke={COLORS.yellow} strokeWidth={2.5} dot={false} connectNulls />
              <Line dataKey="SPI" stroke={COLORS.blue} strokeWidth={2.5} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
      <div className="grid two-one">
        <Card title="Decision log" hint="What you chose and what it caused">
          {!s.decisions.length && <p className="empty">No decisions yet. Advance the project to meet the first event.</p>}
          <ul className="decisions">
            {[...s.decisions].reverse().map((d) => (
              <li key={d.scenario}>
                <div><Badge value={`Week ${d.week}`} /> <b>{d.title}</b>{d.prepared && <Badge value="Pass" label="Risk prepared" />}</div>
                <p>{d.choice} · cost {money(d.cost)} · delay {d.delay} wk</p>
                <small>{d.lesson}</small>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Recovery actions" hint="Available while future delay is pending">
          <div className="stack">
            <button className="btn ghost" disabled={s.pending <= 0} onClick={() => sim(recover, 'crash')}>Crash schedule · 3,000 TND, −0.5 wk</button>
            <button className="btn ghost" disabled={s.pending <= 0} onClick={() => sim(recover, 'fast')}>Fast-track · −0.5 wk, quality risk</button>
            <p className="note">Pending delay: <b>{s.pending} week(s)</b>. Crashing adds cost; fast-tracking overlaps activities. You can also over-allocate resources to catch up lost time.</p>
            <p className="note">The estimate at completion treats event costs as one-off: AC + remaining work at planned cost, adjusted for lasting efficiency losses. The second figure uses AC + (BAC − EV) ÷ CPI.</p>
            <p className="note">BAC covers the work packages (without contingency). Unplanned spending counts in actual cost, so it lowers CPI. SPI returns to 1.00 at completion even when late, so read it with SPI(t).</p>
          </div>
        </Card>
      </div>
    </>
  )
}
