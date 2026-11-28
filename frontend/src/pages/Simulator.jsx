import { useState } from 'react'
import { FastForward, Play, RotateCcw, Zap } from 'lucide-react'
import { useStore } from '../store/AppStore.jsx'
import { END, advance, advanceToEvent, decide, health, indicators, isFinished, pendingScenario, phaseIndex, qualityStatus } from '../store/simulator.js'
import { PHASES, PROJECT } from '../data/baseline.js'
import { Badge, Modal, PageHeader, Tabs } from '../components/ui.jsx'
import { money } from '../lib/format.js'
import Overview from './sim/Overview.jsx'
import Schedule from './sim/Schedule.jsx'
import Resources from './sim/Resources.jsx'
import Risks from './sim/Risks.jsx'
import Changes from './sim/Changes.jsx'
import Quality from './sim/Quality.jsx'
import Procurement from './sim/Procurement.jsx'
import Baseline from './sim/Baseline.jsx'

const TABS = [
  ['overview', 'Performance', Overview], ['schedule', 'Schedule', Schedule], ['resources', 'Budget & resources', Resources],
  ['risks', 'Risks', Risks], ['changes', 'Change requests', Changes], ['quality', 'Quality', Quality],
  ['procurement', 'Procurement', Procurement], ['baseline', 'Baseline', Baseline],
]

export function impactText(e) {
  const out = []
  if (e.cost) out.push(`Cost +${money(e.cost)}`)
  if (e.delay) out.push(`Delay +${e.delay} wk`)
  if (e.scope) out.push(`Scope ${e.scope}%`)
  if (e.cut) out.push(`Baseline −${money(e.cut)}`)
  if (e.eff) out.push(`Cost efficiency worsens ${Math.round(e.eff * 100)}%`)
  if (e.remediate) out.push('Failed quality criteria fixed')
  else if (e.metrics && Object.values(e.metrics).some((v) => v !== 0)) out.push('Affects quality results')
  return out.length ? out : ['No direct impact']
}

function Scorecard({ s }) {
  const k = indicators(s)
  const failed = qualityStatus(s).filter((q) => !q.pass)
  const checks = [
    ['Schedule', k.delay < 0.5, k.delay < 0.5 ? 'Delivered on the baseline' : `Finished about ${k.delay} week(s) late`],
    ['Budget', k.ac <= PROJECT.ceiling, `${money(k.ac)} spent against a ${money(PROJECT.ceiling)} ceiling`],
    ['Quality', !failed.length, failed.length ? `Not met: ${failed.map((q) => q.name).join(', ')}` : 'All acceptance targets met'],
    ['Scope', s.scope >= 97, `${s.scope}% of the planned scope delivered`],
  ]
  const passed = checks.filter((c) => c[1]).length
  return (
    <section className="scorecard">
      <h2>Project closure scorecard: {passed} of 4 objectives met</h2>
      <p>{failed.length ? 'Formal acceptance cannot be obtained while quality criteria are open.' : 'Acceptance criteria are met and the pilot can be handed over.'}</p>
      <div>{checks.map(([name, ok, text]) => <article key={name}><Badge value={ok ? 'Pass' : 'Fail'} /><b>{name}</b><span>{text}</span></article>)}</div>
    </section>
  )
}

export default function Simulator() {
  const { simulation: s, sim, resetSimulation } = useStore()
  const [tab, setTab] = useState('overview')
  const [confirm, setConfirm] = useState(false)
  const scenario = pendingScenario(s)
  const done = isFinished(s)
  const status = health(s)
  const phase = PHASES[phaseIndex(s)] || PHASES.at(-1)
  const View = TABS.find((t) => t[0] === tab)[2]
  const failed = qualityStatus(s).filter((q) => !q.pass)

  return (
    <>
      <PageHeader title="Project Management Simulator" subtitle="Lead the 24-week ERP pilot plus 2 weeks of hypercare. Every decision has consequences.">
        <button className="btn ghost" onClick={() => setConfirm(true)}><RotateCcw size={16} />Restart</button>
        <button className="btn ghost" disabled={!!scenario || done} onClick={() => sim(advanceToEvent)}><FastForward size={16} />Run to next event</button>
        <button className="btn primary" disabled={!!scenario || done} onClick={() => sim(advance)}><Play size={16} />Advance 1 week</button>
      </PageHeader>

      <div className="sim-status">
        <div className="week"><strong>Week {s.week}</strong><span>{done ? 'Project closed' : phase.name}</span></div>
        <div className="progress">
          <div><span>Work completed: {s.progress.toFixed(1)} of {END} baseline weeks</span><b>{Math.round((s.progress / END) * 100)}%</b></div>
          <progress value={s.progress} max={END} />
        </div>
        <div className="rag">{Object.entries(status).map(([k, v]) => <span key={k} className={v}><i />{k}: {v === 'green' ? 'On track' : v === 'amber' ? 'Watch' : 'Critical'}</span>)}</div>
      </div>

      {scenario && (
        <section className="scenario" aria-live="polite">
          <header>
            <Zap size={20} fill="currentColor" />
            <div><small>{scenario.gate ? 'Readiness gate' : 'Unexpected event'} · decision required</small><h2>{scenario.title}</h2><p>{scenario.story}</p></div>
          </header>
          {s.risks.find((r) => r.id === scenario.risk)?.status === 'Mitigating' && (
            <p className="prepared">Your funded response to {scenario.risk} halves the harmful impact of this event.</p>
          )}
          {scenario.gate && <p className="prepared">{failed.length ? `Criteria currently failing: ${failed.map((q) => q.name).join(', ')}.` : 'All readiness criteria are currently met.'}</p>}
          <div className="options">
            {scenario.options.map((o, i) => (
              <button key={o.label} onClick={() => sim(decide, i)}>
                <b>{o.label}</b>
                <span>{impactText(o.effects).map((t) => <em key={t}>{t}</em>)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {done && <Scorecard s={s} />}

      <Tabs value={tab} onChange={setTab} tabs={TABS.map(([id, label]) => ({
        id, label, count: id === 'changes' ? s.changes.filter((c) => c.status === 'Submitted').length : 0,
      }))} />
      <View />

      {confirm && (
        <Modal title="Restart the simulation?" onClose={() => setConfirm(false)}>
          <p>Decisions, risks, changes and scores return to week 0. ERP records are not affected.</p>
          <div className="modal-foot">
            <button className="btn ghost" onClick={() => setConfirm(false)}>Cancel</button>
            <button className="btn danger" onClick={() => { resetSimulation(); setConfirm(false) }}>Restart</button>
          </div>
        </Modal>
      )}
    </>
  )
}
