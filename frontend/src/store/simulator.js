// Project simulation engine (pure functions, no UI).
import { BUDGET, CANDIDATES, CRITERIA, PHASES, PROJECT, QUALITY, RISKS, ROLES_LOAD, MILESTONES } from '../data/baseline.js'
import { SCENARIOS } from '../data/scenarios.js'

export const END = PROJECT.weeks + PROJECT.hypercare
const DELAY_COST = 700 // TND of overhead per lost week (assumption)
const POINT_COST = 6 // TND per extra allocation point per week (assumption)
const r2 = (n) => Math.round(n * 100) / 100

export function weeklyPlan() {
  const plan = Array(END).fill(0)
  BUDGET.forEach((b) => {
    for (let w = b.from; w <= b.to; w++) plan[w - 1] += b.amount / (b.to - b.from + 1)
  })
  return plan
}

// Planned value of the first t weeks (t may be fractional)
export function cumulative(plan, t) {
  const whole = Math.floor(t)
  let total = 0
  for (let i = 0; i < Math.min(whole, plan.length); i++) total += plan[i]
  if (whole < plan.length) total += plan[whole] * (t - whole)
  return total
}

export function createSimulation() {
  return {
    week: 0, progress: 0, pending: 0, ac: 0, eff: 1, spent: 0, scope: 100,
    plan: weeklyPlan(),
    metrics: Object.fromEntries(QUALITY.map((q) => [q.id, q.base])),
    risks: RISKS.map((r) => ({ ...r, status: 'Open' })),
    allocation: Object.fromEntries(ROLES_LOAD.map((r) => [r.role, [...r.load]])),
    decisions: [], milestones: {}, history: [{ week: 0, pv: 0, ev: 0, ac: 0, cpi: 1, spi: 1 }],
    changes: [
      { id: 'CR-001', week: 0, title: 'Additional service performance Power BI page', reason: 'After-sales wants a view of work-order ageing', cost: 2500, delay: 0.5, scope: 2, outOfScope: false, status: 'Submitted' },
      { id: 'CR-002', week: 0, title: 'Customer mobile application', reason: 'Let customers follow rentals on their phone', cost: 30000, delay: 6, scope: 15, outOfScope: true, status: 'Submitted' },
    ],
    scores: Object.fromEntries(CANDIDATES.map((c) => [c, Object.fromEntries(CRITERIA.map((k) => [k.id, 3]))])),
    log: [],
  }
}

export const pendingScenario = (s) =>
  SCENARIOS.find((x) => s.progress >= x.at - 1e-6 && !s.decisions.some((d) => d.scenario === x.id)) || null

export const isFinished = (s) => s.progress >= END - 1e-6 && !pendingScenario(s)

export const phaseIndex = (s) => {
  const w = Math.min(END, Math.floor(s.progress + 1e-6) + 1)
  return PHASES.findIndex((p) => w >= p.start && w <= p.end)
}

export function indicators(s) {
  const bac = s.plan.reduce((a, b) => a + b, 0)
  const pv = cumulative(s.plan, Math.min(s.week, END))
  const ev = cumulative(s.plan, s.progress)
  const ac = s.ac
  const cpi = ac > 0 ? ev / ac : 1
  const spi = pv > 0 ? ev / pv : 1
  const spiT = s.week > 0 ? s.progress / s.week : 1
  // Events are one-off costs, so the main forecast prices remaining work at the plan (adjusted for lasting
  // efficiency losses). eacCpi is the forecast if today's CPI continued for all remaining work.
  const eac = ac + (bac - ev) * s.eff
  const eacCpi = ac > 0 && ev > 0 ? ac + (bac - ev) / cpi : eac
  const lost = Math.max(0, s.week - s.progress) + s.pending
  const delay = r2(lost)
  // Any cost above the value of the work performed has to be covered by the contingency reserve
  const contingencyUsed = Math.max(0, ac - ev)
  const contingencyLeft = PROJECT.contingency - contingencyUsed
  return {
    bac, pv, ev, ac, cpi, spi, spiT, eac, eacCpi, etc: Math.max(0, eac - ac), vac: bac - eac,
    tcpi: bac - ac > 0 ? (bac - ev) / (bac - ac) : null,
    sv: ev - pv, cv: ev - ac, delay, goLive: r2(PROJECT.weeks + delay), contingencyUsed, contingencyLeft,
  }
}

export function qualityStatus(s) {
  return QUALITY.map((q) => {
    const value = s.metrics[q.id]
    return { ...q, value, pass: q.lowerIsBetter ? value <= q.target : value >= q.target - 1e-9, isMeasured: s.progress >= q.measured }
  })
}

export function health(s) {
  const k = indicators(s)
  const failed = qualityStatus(s).filter((q) => !q.pass).length
  const rag = (good, ok) => (good ? 'green' : ok ? 'amber' : 'red')
  const items = {
    Schedule: rag(k.delay <= 0.5, k.delay <= 2),
    Cost: rag(k.contingencyLeft >= 10000 && k.eac <= PROJECT.ceiling, k.contingencyLeft >= 0 && k.eac <= PROJECT.ceiling),
    Quality: rag(failed === 0, failed <= 2),
    Scope: rag(s.scope >= 97, s.scope >= 88),
  }
  const values = Object.values(items)
  return { ...items, Overall: values.includes('red') ? 'red' : values.includes('amber') ? 'amber' : 'green' }
}

export function milestoneStatus(s) {
  const delay = indicators(s).delay
  return MILESTONES.map((m) => {
    const actual = s.milestones[m.week]
    const forecast = actual ?? Math.ceil(m.week + delay - 1e-6)
    const status = actual ? (actual > m.week ? 'Achieved late' : 'Achieved') : forecast > m.week ? 'At risk' : 'Planned'
    return { ...m, actual, forecast, status }
  })
}

const addLog = (s, text) => s.log.unshift({ week: s.week, text })

function recordMilestones(s) {
  MILESTONES.forEach((m) => {
    if (!s.milestones[m.week] && s.progress >= m.week - 1e-6) s.milestones[m.week] = Math.max(1, s.week)
  })
}

function snapshot(s) {
  const k = indicators(s)
  const point = { week: s.week, pv: Math.round(k.pv), ev: Math.round(k.ev), ac: Math.round(k.ac), cpi: r2(k.cpi), spi: r2(k.spi) }
  s.history = [...s.history.filter((h) => h.week !== s.week), point]
}

function applyEffects(s, e, factor = 1) {
  const cost = Math.round((e.cost || 0) * factor)
  const delay = (e.delay || 0) * factor
  s.ac += cost
  s.spent += cost
  s.pending += delay
  s.eff += (e.eff || 0) * factor
  s.scope = Math.max(0, Math.min(120, s.scope + (e.scope || 0)))
  if (e.cut) {
    const from = Math.ceil(s.progress - 1e-6)
    const remaining = s.plan.slice(from).reduce((a, b) => a + b, 0)
    if (remaining > 0) {
      const ratio = Math.max(0, remaining - e.cut) / remaining
      s.plan = s.plan.map((v, i) => (i >= from ? v * ratio : v))
    }
  }
  Object.entries(e.metrics || {}).forEach(([key, change]) => {
    // Only the harmful part of an impact is reduced by a prepared risk response
    const q = QUALITY.find((x) => x.id === key)
    const harmful = q.lowerIsBetter ? change > 0 : change < 0
    let applied = harmful ? change * factor : change
    if (key === 'acceptance' || key === 'defects') applied = Math.sign(applied) * Math.round(Math.abs(applied))
    const max = key === 'defects' ? 99 : key === 'acceptance' ? 5 : 100
    s.metrics[key] = r2(Math.max(0, Math.min(max, s.metrics[key] + applied)))
  })
  return { cost, delay }
}

export function decide(state, index) {
  const scenario = pendingScenario(state)
  if (!scenario) throw new Error('There is no decision waiting.')
  const option = scenario.options[index]
  if (!option) throw new Error('Unknown option.')
  const s = structuredClone(state)
  const risk = s.risks.find((r) => r.id === scenario.risk)
  const prepared = risk?.status === 'Mitigating'
  if (option.effects.remediate) {
    QUALITY.forEach((q) => {
      const v = s.metrics[q.id]
      s.metrics[q.id] = q.lowerIsBetter ? Math.min(v, q.target) : Math.max(v, q.target)
    })
  }
  const impact = applyEffects(s, option.effects, prepared ? 0.5 : 1)
  if (risk) risk.status = 'Occurred'
  s.decisions.push({ scenario: scenario.id, title: scenario.title, choice: option.label, lesson: option.lesson, week: s.week, prepared, ...impact })
  addLog(s, `${scenario.title}: ${option.label}`)
  snapshot(s)
  return s
}

export function advance(state) {
  if (pendingScenario(state)) throw new Error('Make the pending decision first.')
  if (isFinished(state)) throw new Error('The project is complete.')
  const s = structuredClone(state)
  const phase = Math.max(0, phaseIndex(s))
  let planned = 0, covered = 0, extra = 0
  ROLES_LOAD.forEach((r) => {
    const base = r.load[phase]
    const now = s.allocation[r.role][phase]
    planned += base
    covered += Math.min(base, now)
    extra += Math.max(0, now - base)
  })
  const capacity = planned ? covered / planned : 1
  const absorbed = Math.min(s.pending, 0.6)
  s.pending = r2(s.pending - absorbed)
  const boost = planned ? Math.min(0.3, extra / planned) : 0
  s.week += 1
  const gain = Math.max(0, capacity - absorbed) + boost
  const next = Math.min(END, s.week, s.progress + gain)
  const before = cumulative(s.plan, s.progress)
  const lost = Math.max(0, 1 - (next - s.progress))
  s.progress = r2(next)
  const overhead = lost * DELAY_COST + extra * POINT_COST
  s.ac += (cumulative(s.plan, s.progress) - before) * s.eff + overhead
  if (Object.values(s.allocation).some((a) => a[phase] > 100)) {
    s.metrics.cases = r2(Math.max(0, s.metrics.cases - 0.15))
    addLog(s, 'Over-allocation above 100% is reducing test quality')
  }
  recordMilestones(s)
  snapshot(s)
  return s
}

export function advanceToEvent(state) {
  let previous = state
  let s = advance(state)
  for (let i = 0; i < 60 && !pendingScenario(s) && !isFinished(s); i++) {
    // Stop when nothing can move, for example when a phase has no resources
    if (s.progress === previous.progress && s.pending === previous.pending) break
    previous = s
    s = advance(s)
  }
  return s
}

export function respondToRisk(state, id) {
  const s = structuredClone(state)
  const risk = s.risks.find((r) => r.id === id)
  if (!risk || risk.status !== 'Open') throw new Error('Only open risks can receive a response.')
  risk.status = 'Mitigating'
  risk.p = Math.max(1, risk.p - 1)
  s.ac += risk.responseCost
  s.spent += risk.responseCost
  addLog(s, `Risk response funded for ${risk.id} (${risk.responseCost} TND)`)
  snapshot(s)
  return s
}

export function addRisk(state, input) {
  const name = String(input.name || '').trim()
  if (!name) throw new Error('Describe the risk.')
  const s = structuredClone(state)
  const n = Math.max(0, ...s.risks.map((r) => Number(r.id.slice(1)))) + 1
  s.risks.push({
    id: `R${n}`, name, p: Number(input.p), i: Number(input.i), owner: String(input.owner || '').trim() || 'PM',
    response: String(input.response || '').trim() || 'To be defined', responseCost: 500, status: 'Open',
  })
  addLog(s, `New risk registered: ${name}`)
  return s
}

export function updateRisk(state, id, patch) {
  const s = structuredClone(state)
  Object.assign(s.risks.find((r) => r.id === id), patch)
  return s
}

export function recover(state, method) {
  const s = structuredClone(state)
  if (indicators(s).delay <= 0) throw new Error('The project is not behind schedule.')
  if (isFinished(s)) throw new Error('The project is complete.')
  // Reduce the delay that has not happened yet; a recovery cannot invent completed work
  if (s.pending <= 0) throw new Error('Remaining delay is already lost time. Add resources in the allocation table to catch up.')
  s.pending = r2(Math.max(0, s.pending - 0.5))
  if (method === 'crash') {
    s.ac += 3000
    s.spent += 3000
    addLog(s, 'Schedule crashing: 3,000 TND spent to recover up to 0.5 week')
  } else {
    s.metrics.cases = r2(s.metrics.cases - 0.8)
    s.metrics.refresh = r2(s.metrics.refresh - 0.3)
    addLog(s, 'Fast-tracking: activities overlapped, quality exposure increased')
  }
  snapshot(s)
  return s
}

export function submitChange(state, input) {
  const title = String(input.title || '').trim()
  const reason = String(input.reason || '').trim()
  if (!title || !reason) throw new Error('A change request needs a title and a reason.')
  const cost = Number(input.cost), delay = Number(input.delay), scope = Number(input.scope)
  if ([cost, delay, scope].some((v) => !Number.isFinite(v)) || cost < 0 || delay < 0) throw new Error('Check the impact values.')
  const s = structuredClone(state)
  const id = `CR-${String(s.changes.length + 1).padStart(3, '0')}`
  s.changes.push({ id, week: s.week, title, reason, cost, delay, scope, outOfScope: !!input.outOfScope, status: 'Submitted' })
  addLog(s, `${id} submitted: ${title}`)
  return s
}

export function reviewChange(state, id, approve) {
  const s = structuredClone(state)
  const c = s.changes.find((x) => x.id === id)
  if (!c || c.status !== 'Submitted') throw new Error('This change request is already closed.')
  if (approve && c.outOfScope) throw new Error('This touches an excluded item. It belongs to a separate future project and cannot be approved here.')
  if (approve && isFinished(s)) throw new Error('The project is complete.')
  c.status = approve ? 'Approved' : 'Rejected'
  c.reviewed = s.week
  if (approve) applyEffects(s, c)
  addLog(s, `${id} ${c.status.toLowerCase()}`)
  snapshot(s)
  return s
}

export function setAllocation(state, role, phase, value) {
  const s = structuredClone(state)
  s.allocation[role][phase] = Math.max(0, Math.min(150, Math.round(Number(value) || 0)))
  return s
}

export function setScore(state, candidate, criterion, value) {
  const s = structuredClone(state)
  s.scores[candidate][criterion] = Math.max(1, Math.min(5, Number(value)))
  return s
}

export const weightedScore = (scores) => r2(CRITERIA.reduce((t, c) => t + (scores[c.id] * c.weight) / 100, 0))
