// Source: "DigitalBoost PARENIN - Final Project Decisions & Integrated Planning Baseline".
// Items marked "simulator assumption" are not in that document and were added for the simulation.

export const PROJECT = {
  name: 'DigitalBoost PARENIN', type: 'ERP implementation and operational integration',
  site: 'PARENIN – Base de Séjoumi, Tunis (proposed; suitability to be confirmed)',
  strategy: 'Integrated single-site pilot', weeks: 24, hypercare: 2, ceiling: 200000, contingency: 26000, users: 25,
}

export const PHASES = [
  { id: 'init', name: 'Initiation', start: 1, end: 2, output: 'Charter, stakeholder register, kick-off and governance' },
  { id: 'req', name: 'Requirements', start: 3, end: 5, output: 'Process assessment and approved requirements' },
  { id: 'proc', name: 'Procurement', start: 6, end: 8, output: 'RFP/RFQ, evaluation, selection and contract' },
  { id: 'conf', name: 'ERP configuration', start: 9, end: 14, output: 'Configured pilot modules and reviewed workflows' },
  { id: 'data', name: 'Data preparation & integration', start: 15, end: 18, output: 'Validated migration package and integrated modules' },
  { id: 'test', name: 'Testing & UAT', start: 19, end: 21, output: 'Test evidence, defect resolution and UAT acceptance' },
  { id: 'train', name: 'Training & go-live preparation', start: 22, end: 23, output: 'Trained users and readiness approval' },
  { id: 'live', name: 'Pilot go-live', start: 24, end: 24, output: 'Operational pilot deployment' },
  { id: 'care', name: 'Hypercare', start: 25, end: 26, output: 'Initial support, issue resolution and handover' },
]

export const MILESTONES = [
  { week: 2, name: 'Project Charter approved' },
  { week: 5, name: 'Requirements approved' },
  { week: 8, name: 'Implementation partner selected and contract agreed' },
  { week: 14, name: 'Configuration complete' },
  { week: 18, name: 'Data migration preparation and integration complete' },
  { week: 21, name: 'Testing and UAT accepted' },
  { week: 23, name: 'Training complete and go-live readiness reviewed' },
  { week: 24, name: 'Pilot go-live' },
  { week: 26, name: 'Hypercare closed and handover accepted' },
]

// from/to = weeks over which the cost is planned (simulator assumption)
export const BUDGET = [
  { name: 'ERP software / licensing', amount: 20000, from: 9, to: 10 },
  { name: 'Implementation and configuration', amount: 60000, from: 9, to: 20 },
  { name: 'Data cleaning / migration', amount: 15000, from: 15, to: 18 },
  { name: 'Integration', amount: 18000, from: 15, to: 19 },
  { name: 'Power BI dashboards / reporting', amount: 12000, from: 17, to: 22 },
  { name: 'Training / change management', amount: 10000, from: 10, to: 23 },
  { name: 'Testing / quality assurance', amount: 8000, from: 19, to: 21 },
  { name: 'Hosting / infrastructure / security', amount: 8000, from: 9, to: 12 },
  { name: 'Internal project coordination', amount: 13000, from: 1, to: 24 },
  { name: 'Go-live / initial support', amount: 10000, from: 24, to: 26 },
]

export const USERS = [
  { name: 'Sales & Rental', users: 4 }, { name: 'Inventory', users: 7 }, { name: 'Purchasing', users: 3 },
  { name: 'After-Sales', users: 6 }, { name: 'Finance', users: 3 }, { name: 'Management / Key Users', users: 2 },
]

// Planned load in % per phase, in the order of PHASES (simulator assumption; roles from the document)
export const ROLES_LOAD = [
  { role: 'Project Sponsor', load: [30, 15, 20, 10, 10, 10, 20, 30, 10] },
  { role: 'Project Manager', load: [90, 80, 80, 80, 80, 80, 90, 100, 60] },
  { role: 'Business Analyst', load: [50, 100, 70, 60, 40, 50, 30, 20, 20] },
  { role: 'IT / Technical Lead', load: [30, 40, 50, 70, 90, 70, 40, 90, 60] },
  { role: 'ERP Implementation Partner', load: [0, 0, 20, 100, 90, 70, 50, 80, 60] },
  { role: 'Department Process Owners', load: [20, 60, 40, 30, 30, 60, 40, 50, 30] },
  { role: 'Data / BI Specialist', load: [0, 20, 10, 30, 100, 60, 20, 40, 20] },
  { role: 'Quality Lead', load: [10, 30, 20, 30, 40, 100, 40, 50, 20] },
  { role: 'Change / Training Lead', load: [20, 30, 20, 30, 30, 40, 100, 70, 40] },
  { role: 'End Users', load: [0, 20, 0, 10, 20, 50, 70, 60, 40] },
]

export const QUALITY = [
  { id: 'inv', name: 'Inventory data accuracy', target: 98, base: 98.6, unit: '%', measured: 18 },
  { id: 'invoice', name: 'Invoice data accuracy', target: 99, base: 99.4, unit: '%', measured: 21 },
  { id: 'critical', name: 'Critical test scenarios passed', target: 100, base: 100, unit: '%', measured: 21 },
  { id: 'cases', name: 'Planned test cases passed', target: 95, base: 96.5, unit: '%', measured: 21 },
  { id: 'defects', name: 'Unresolved critical defects', target: 0, base: 0, unit: '', measured: 21, lowerIsBetter: true },
  { id: 'training', name: 'Designated pilot users trained', target: 100, base: 100, unit: '%', measured: 23 },
  { id: 'acceptance', name: 'Process-owner acceptance (functions signed)', target: 5, base: 5, unit: '/5', measured: 23 },
  { id: 'refresh', name: 'Dashboard refresh success', target: 98, base: 98.9, unit: '%', measured: 21 },
]

// p and i: 1 = Low, 2 = Medium, 3 = High. responseCost is a simulator assumption.
export const RISKS = [
  { id: 'R1', name: 'Poor existing data quality', p: 3, i: 3, response: 'Profile, clean, reconcile and validate data before migration.', owner: 'Data Lead', responseCost: 2500 },
  { id: 'R2', name: 'Employee resistance', p: 2, i: 3, response: 'Involve users early, communicate benefits and provide role-based training.', owner: 'Change Lead', responseCost: 1200 },
  { id: 'R3', name: 'Supplier delays', p: 2, i: 3, response: 'Use contractual milestones, progress reviews and escalation.', owner: 'PM', responseCost: 800 },
  { id: 'R4', name: 'Integration difficulties', p: 2, i: 3, response: 'Perform technical assessment and early integration tests.', owner: 'Technical Lead', responseCost: 2000 },
  { id: 'R5', name: 'Budget overrun', p: 2, i: 3, response: 'Monitor actuals, control changes and manage contingency.', owner: 'Cost Manager', responseCost: 600 },
  { id: 'R6', name: 'Scope expansion', p: 3, i: 2, response: 'Maintain approved scope baseline and formal change control.', owner: 'PM', responseCost: 500 },
  { id: 'R7', name: 'Insufficient training', p: 2, i: 3, response: 'Plan role-based training and track attendance/readiness.', owner: 'Change Lead', responseCost: 1000 },
  { id: 'R8', name: 'Unauthorized access / data exposure', p: 2, i: 3, response: 'Assess security, apply role-based access and test permissions.', owner: 'IT Lead', responseCost: 1200 },
  { id: 'R9', name: 'Delayed management decisions', p: 2, i: 2, response: 'Agree decision deadlines and escalation route.', owner: 'PM', responseCost: 300 },
]

export const SCOPE_IN = [
  'Assess existing processes and define pilot requirements', 'Evaluate ERP alternatives, procure and contract an implementation partner',
  'Configure agreed ERP modules, using standard functionality where practical', 'Clean, migrate and validate only the data required for the pilot',
  'Integrate selected functions and configure role-based access', 'Develop selected Power BI dashboards and limited workflow automation',
  'Functional, integration and user acceptance testing', 'Training materials, user training and change management',
  'Pilot deployment, two weeks of hypercare and handover',
]

export const SCOPE_OUT = [
  'Company-wide rollout', 'Complete replacement of every existing IT system', 'Manufacturing / production planning, payroll and full HR',
  'E-commerce, customer mobile application, advanced AI or predictive maintenance', 'Major hardware or infrastructure transformation',
  'Long-term support beyond the two-week hypercare',
]

export const COMMUNICATIONS = [
  ['Sponsor', 'Status, major risks, budget and decisions', 'Monthly and at key decisions', 'Report / meeting · PM'],
  ['Project team', 'Progress, tasks, issues and dependencies', 'Weekly', 'Project meeting · PM'],
  ['Process owners', 'Requirements, process changes and approvals', 'Every two weeks', 'Workshops · Business Analyst'],
  ['Pilot users', 'Updates, training and deployment', 'At relevant milestones', 'Email / meetings · Change Lead'],
  ['ERP supplier', 'Technical progress, issues and deliverables', 'Weekly', 'Technical meeting · Technical Lead'],
  ['Management', 'Milestone results and go-live readiness', 'At milestones', 'Formal review · PM'],
]

export const CRITERIA = [
  { id: 'fit', name: 'Functional fit with approved requirements', weight: 30 },
  { id: 'tco', name: 'Total cost of ownership', weight: 20 },
  { id: 'exp', name: 'ERP implementation experience', weight: 15 },
  { id: 'sec', name: 'Technical compatibility and security', weight: 15 },
  { id: 'support', name: 'Local support and maintenance', weight: 10 },
  { id: 'method', name: 'Implementation methodology and timeline', weight: 10 },
]

export const CANDIDATES = ['Odoo Enterprise', 'Dynamics 365 Business Central', 'SAP Business One']
