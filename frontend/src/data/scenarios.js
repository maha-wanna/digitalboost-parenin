// Unexpected events. All impacts are fictional simulator assumptions.
// at: project progress (baseline week) that triggers the event.
// effects: cost (TND), delay (weeks), scope (% points), eff (change in cost efficiency),
//          cut (TND removed from the cost baseline), metrics (changes to quality measures)
export const SCENARIOS = [
  {
    id: 'S1', at: 2, risk: 'R9', title: 'Process owners are not available',
    story: 'Two department process owners cannot attend the kick-off workshops. Charter decisions are at risk.',
    options: [
      { label: 'Escalate to the sponsor and agree decision deadlines', effects: { cost: 300 }, lesson: 'Early escalation is cheap and protects the schedule.' },
      { label: 'Wait until everyone is available', effects: { delay: 1 }, lesson: 'Waiting keeps cost low but moves every dependent activity.' },
      { label: 'Proceed without their input', effects: { metrics: { acceptance: -1, cases: -1 } }, lesson: 'Skipping process owners shows up later as rejected acceptance.' },
    ],
  },
  {
    id: 'S2', at: 4, risk: 'R6', title: 'Request to add an online sales portal',
    story: 'A stakeholder asks for e-commerce and a customer mobile app. Both are listed as out of scope.',
    options: [
      { label: 'Reject through change control and log it for a future phase', effects: {}, lesson: 'A clear scope baseline lets you say no without conflict.' },
      { label: 'Commission a short feasibility note for a future phase', effects: { cost: 1500 }, lesson: 'Acceptable if funded and recorded, with no change to pilot scope.' },
      { label: 'Accept it informally to please the stakeholder', effects: { cost: 7000, delay: 2, metrics: { cases: -2 } }, lesson: 'Unapproved scope creep consumes contingency, time and test capacity.' },
    ],
  },
  {
    id: 'S3', at: 7, risk: 'R3', title: 'Supplier proposals are late',
    story: 'Only one qualified provider has answered the RFP by the deadline. Selection must be competitive.',
    options: [
      { label: 'Extend the deadline to keep real competition', effects: { delay: 1.5 }, lesson: 'Protects value for money at the cost of the critical path.' },
      { label: 'Escalate, hold clarification sessions and compress evaluation', effects: { cost: 1200, delay: 0.5 }, lesson: 'A balanced response using contractual and communication levers.' },
      { label: 'Select the only respondent immediately', effects: { eff: 0.04, metrics: { cases: -0.5, refresh: -0.4 } }, lesson: 'No competition weakens price, fit and quality for the rest of the project.' },
    ],
  },
  {
    id: 'S4', at: 11, risk: 'R2', title: 'Warehouse staff resist the new process',
    story: 'Users say the new stock transactions are slower and some keep using spreadsheets.',
    options: [
      { label: 'Run key-user workshops and adapt training', effects: { cost: 1500, metrics: { inv: 0.2 } }, lesson: 'Involving users early builds adoption and data quality.' },
      { label: 'Customise screens to mimic the old way of working', effects: { cost: 4500, delay: 1, eff: 0.02 }, lesson: 'Customisation contradicts the standard-first approach and adds effort.' },
      { label: 'Ignore it and enforce the process at go-live', effects: { metrics: { inv: -1.2, acceptance: -1 } }, lesson: 'Resistance does not disappear; it becomes inaccurate data.' },
    ],
  },
  {
    id: 'S5', at: 13, risk: 'R5', title: 'Partner requests extra configuration days',
    story: 'The implementation partner estimates more effort than planned for rental and service workflows.',
    options: [
      { label: 'Negotiate and return to standard functionality', effects: { cost: 1200, delay: 0.5 }, lesson: 'Standard-first keeps the baseline defensible.' },
      { label: 'Pay for all extra days', effects: { cost: 6000 }, lesson: 'Schedule is protected but contingency shrinks quickly.' },
      { label: 'Approve a formal change that simplifies one workflow', effects: { scope: -5, cut: 4000 }, lesson: 'Controlled descoping re-baselines cost and reduces delivered scope.' },
    ],
  },
  {
    id: 'S6', at: 15, risk: 'R1', title: 'Data migration problem',
    story: 'Profiling reveals duplicate customers and incomplete spare-part records. Migration cannot proceed as planned.',
    options: [
      { label: 'Increase resources: add data cleansing support', effects: { cost: 4500, delay: 0.5, metrics: { inv: 0.1 } }, lesson: 'Buying capacity protects quality and most of the schedule.' },
      { label: 'Extend the schedule and clean with the current team', effects: { delay: 2, cost: 1000 }, lesson: 'Cheaper in cash, but go-live moves and overhead accumulates.' },
      { label: 'Reduce scope: migrate only priority records', effects: { scope: -8, cut: 3000, delay: 0.25, metrics: { inv: -0.4 } }, lesson: 'Reduces effort, but the pilot delivers less and accuracy is exposed.' },
    ],
  },
  {
    id: 'S7', at: 17, risk: 'R4', title: 'Stock and invoicing integration fails',
    story: 'Some stock movements do not produce matching finance entries in integration tests.',
    options: [
      { label: 'Bring in a specialist integrator', effects: { cost: 3000, delay: 0.25 }, lesson: 'Specialist support was identified as a procure-externally item.' },
      { label: 'Fix internally with extra testing cycles', effects: { delay: 1.5 }, lesson: 'Builds internal knowledge but consumes time.' },
      { label: 'Use a manual reconciliation workaround', effects: { metrics: { invoice: -1, refresh: -1.2, defects: 1 } }, lesson: 'Workarounds move the problem into data accuracy and open defects.' },
    ],
  },
  {
    id: 'S8', at: 19, risk: 'R8', title: 'Excessive access rights discovered',
    story: 'A permission test shows that sales users can view and edit finance records.',
    options: [
      { label: 'Redesign roles and retest permissions', effects: { cost: 1500, delay: 0.5 }, lesson: 'Role-based access is part of the approved scope.' },
      { label: 'Patch only the reported screens', effects: { cost: 800, metrics: { cases: -1.8 } }, lesson: 'Partial fixes leave other test cases failing.' },
      { label: 'Accept the risk until after go-live', effects: { metrics: { defects: 2, critical: -5, acceptance: -1 } }, lesson: 'An open security defect blocks a responsible go-live.' },
    ],
  },
  {
    id: 'S9', at: 22, risk: 'R7', title: 'Training attendance is low',
    story: 'Operational workload means several pilot users miss their role-based sessions.',
    options: [
      { label: 'Add catch-up sessions and key-user coaching', effects: { cost: 1200, delay: 0.25 }, lesson: 'The target is 100% of designated users trained.' },
      { label: 'Postpone training until everyone can attend', effects: { delay: 1 }, lesson: 'Meets the target but moves go-live.' },
      { label: 'Send the manual and continue', effects: { metrics: { training: -24, invoice: -0.3 } }, lesson: 'Untrained users fail the readiness gate and create errors.' },
    ],
  },
  {
    id: 'S10', at: 23, gate: true, title: 'Go / No-Go decision',
    story: 'The readiness review compares forecast quality results with the acceptance targets.',
    options: [
      { label: 'Go live as planned', effects: {}, lesson: 'Correct only when every readiness criterion is met.' },
      { label: 'Delay and remediate every failed criterion', effects: { cost: 4000, delay: 1, remediate: true }, lesson: 'A controlled delay protects business continuity.' },
      { label: 'Descope the failing items through change control', effects: { cost: 1500, scope: -10, remediate: true }, lesson: 'Keeps the date by delivering less, with formal approval.' },
    ],
  },
]
