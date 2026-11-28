import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as sim from '../src/store/simulator.js'
import { BUDGET, PROJECT, USERS } from '../src/data/baseline.js'
import { SCENARIOS } from '../src/data/scenarios.js'

const close = (a, b, tolerance = 0.01) => assert.ok(Math.abs(a - b) < tolerance, `${a} is not close to ${b}`)

function play(choose, state = sim.createSimulation()) {
  let s = state
  for (let i = 0; i < 200 && !sim.isFinished(s); i++) {
    s = sim.pendingScenario(s) ? sim.decide(s, choose(s)) : sim.advance(s)
  }
  return s
}

test('baseline matches the decisions document', () => {
  const subtotal = BUDGET.reduce((t, b) => t + b.amount, 0)
  assert.equal(subtotal, 174000)
  assert.equal(subtotal + PROJECT.contingency, 200000)
  assert.equal(USERS.reduce((t, u) => t + u.users, 0), 25)
  close(sim.indicators(sim.createSimulation()).bac, 174000)
})

test('a pending decision blocks progress', () => {
  let s = sim.createSimulation()
  s = sim.advance(sim.advance(s))
  assert.equal(sim.pendingScenario(s).id, 'S1')
  assert.throws(() => sim.advance(s), /decision/)
})

test('with no disruption CPI and SPI stay at 1', () => {
  let s = sim.createSimulation()
  s = sim.advance(s)
  const k = sim.indicators(s)
  close(k.cpi, 1)
  close(k.spi, 1)
})

test('every strategy finishes, meets every event and earns the whole baseline', () => {
  for (const pick of [0, 1, 2]) {
    const s = play(() => pick)
    assert.ok(sim.isFinished(s))
    assert.equal(s.decisions.length, SCENARIOS.length)
    assert.equal(Object.keys(s.milestones).length, 9)
    const k = sim.indicators(s)
    close(k.ev, k.bac)
    close(k.eac, k.ac)
  }
})

test('delay lowers SPI and cost lowers CPI', () => {
  let s = sim.createSimulation()
  while (sim.pendingScenario(s)?.id !== 'S1') s = sim.advance(s)
  const slow = sim.advance(sim.decide(s, 1))
  assert.ok(sim.indicators(slow).spi < 1)
  const paid = sim.decide(s, 0)
  assert.ok(sim.indicators(paid).cpi < 1)
  assert.equal(paid.spent, 300)
})

test('a funded risk response halves the impact', () => {
  const reach = (s) => {
    while (sim.pendingScenario(s)?.id !== 'S1') s = sim.advance(s)
    return sim.decide(s, 1)
  }
  assert.equal(reach(sim.createSimulation()).decisions[0].delay, 1)
  assert.equal(reach(sim.respondToRisk(sim.createSimulation(), 'R9')).decisions[0].delay, 0.5)
})

test('descoping re-baselines cost', () => {
  const s = play((x) => (sim.pendingScenario(x).id === 'S6' ? 2 : 0))
  close(sim.indicators(s).bac, 171000)
  assert.equal(s.scope, 92)
})

test('removing resources stalls the phase', () => {
  let s = sim.createSimulation()
  for (const role of Object.keys(s.allocation)) s = sim.setAllocation(s, role, 0, 0)
  s = sim.advance(s)
  assert.equal(s.progress, 0)
  assert.ok(sim.indicators(s).spi < 1)
  assert.ok(sim.advanceToEvent(s).week <= s.week + 1)
})

test('change control blocks excluded scope', () => {
  const s = sim.createSimulation()
  assert.throws(() => sim.reviewChange(s, 'CR-002', true), /excluded/)
  const approved = sim.reviewChange(s, 'CR-001', true)
  assert.equal(approved.spent, 2500)
  assert.throws(() => sim.reviewChange(approved, 'CR-001', false))
})

test('the readiness gate can repair failed quality criteria', () => {
  const bad = play((x) => (sim.pendingScenario(x).gate ? 0 : 2))
  assert.ok(sim.qualityStatus(bad).some((q) => !q.pass))
  const fixed = play((x) => (sim.pendingScenario(x).gate ? 1 : 2))
  assert.ok(sim.qualityStatus(fixed).every((q) => q.pass))
})

test('weighted supplier score', () => {
  assert.equal(sim.weightedScore({ fit: 5, tco: 3, exp: 3, sec: 3, support: 3, method: 3 }), 3.6)
})
