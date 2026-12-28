export const COMPANY = { name: 'Marenthal Group', legal: 'Marenthal Group SE (fictional)', sector: 'Climate technology for buildings', employees: 4200 };
export const OFFICES = [
  { id: 'ber', city: 'Berlin', country: 'Germany', tz: 'Europe/Berlin', role: 'Headquarters', headcount: 1650, plan2027: 14, active: true },
  { id: 'muc', city: 'Munich', country: 'Germany', tz: 'Europe/Berlin', role: 'Engineering and supply chain', headcount: 1120, plan2027: 11, active: true },
  { id: 'ams', city: 'Amsterdam', country: 'Netherlands', tz: 'Europe/Amsterdam', role: 'Data and security', headcount: 780, plan2027: 9, active: true },
  { id: 'lon', city: 'London', country: 'United Kingdom', tz: 'Europe/London', role: 'Commercial and finance', headcount: 650, plan2027: 6, active: true },
];
export const DEPARTMENTS = [
  { id: 'ai', name: 'AI Engineering', lead: 'u5', active: true },
  { id: 'swe', name: 'Software Engineering', lead: 'u6', active: true },
  { id: 'ds', name: 'Data Science', lead: 'u7', active: true },
  { id: 'fin', name: 'Finance', lead: 'u8', active: true },
  { id: 'ops', name: 'Operations', lead: 'u9', active: true },
  { id: 'pm', name: 'Product Management', lead: 'u10', active: true },
  { id: 'sec', name: 'Cybersecurity', lead: 'u11', active: true },
  { id: 'sales', name: 'Sales', lead: 'u12', active: true },
  { id: 'sc', name: 'Supply Chain', lead: 'u13', active: true },
];
const u = (id, name, title, role, office, city, tz) => ({ id, name, title, role, office, city, tz });
export const USERS = [
  u('u0', 'Ragni Chawala', 'Demo Administrator', 'admin', 'ber', 'Berlin', 'Europe/Berlin'),
  u('u1', 'Mirela Brandtner', 'Senior Recruiter, Technology', 'recruiter', 'ber', 'Berlin', 'Europe/Berlin'),
  u('u2', 'Joost Verhagen', 'Recruiter, Data and Security', 'recruiter', 'ams', 'Amsterdam', 'Europe/Amsterdam'),
  u('u3', 'Priyanka Oduya', 'Recruiter, Commercial and Finance', 'recruiter', 'lon', 'London', 'Europe/London'),
  u('u4', 'Leonhard Aigner', 'Recruiter, Operations and Supply', 'recruiter', 'muc', 'Munich', 'Europe/Berlin'),
  u('u5', 'Dr. Tomasz Wielgosz', 'Head of AI Engineering', 'manager', 'ber', 'Berlin', 'Europe/Berlin'),
  u('u6', 'Annika Solberg', 'Director of Software Engineering', 'manager', 'muc', 'Munich', 'Europe/Berlin'),
  u('u7', 'Femke Rooseboom', 'Head of Data Science', 'manager', 'ams', 'Amsterdam', 'Europe/Amsterdam'),
  u('u8', 'Konrad Eschweiler', 'Group Finance Director', 'manager', 'muc', 'Munich', 'Europe/Berlin'),
  u('u9', 'Silke Hartungen', 'VP Operations', 'manager', 'ber', 'Berlin', 'Europe/Berlin'),
  u('u10', 'Imogen Tarrant', 'Head of Product', 'manager', 'lon', 'London', 'Europe/London'),
  u('u11', 'Yusuf Demirkan', 'Chief Information Security Officer', 'manager', 'ber', 'Berlin', 'Europe/Berlin'),
  u('u12', 'Clara Winterfeld', 'Sales Director DACH', 'manager', 'muc', 'Munich', 'Europe/Berlin'),
  u('u13', 'Bastian Kreuzer', 'Head of Supply Chain', 'manager', 'muc', 'Munich', 'Europe/Berlin'),
  u('u14', 'Noor El-Khatib', 'Principal Engineer', 'interviewer', 'ber', 'Berlin', 'Europe/Berlin'),
  u('u15', 'Callum Ridgeway', 'Staff Engineer', 'interviewer', 'lon', 'London', 'Europe/London'),
  u('u16', 'Sanne Dijkhuis', 'Lead Data Scientist', 'interviewer', 'ams', 'Amsterdam', 'Europe/Amsterdam'),
  u('u17', 'Henrike Lohmann', 'Works Council Liaison', 'viewer', 'ber', 'Berlin', 'Europe/Berlin'),
];
export const PERMISSIONS = [
  ['view', 'View candidates and jobs'], ['editJobs', 'Create and edit requisitions'], ['approveJobs', 'Approve requisitions'],
  ['move', 'Move candidates between stages'], ['decide', 'Record offer, hire and close decisions'], ['schedule', 'Schedule interviews'],
  ['feedback', 'Submit scorecards'], ['notes', 'Write notes and messages'], ['correctAi', 'Correct AI suggestions'], ['privacy', 'Handle privacy requests'], ['settings', 'Change settings'],
];
export const ROLES = [
  { id: 'admin', name: 'Demo Administrator', permissions: PERMISSIONS.map((p) => p[0]) },
  { id: 'recruiter', name: 'Recruiter', permissions: ['view', 'editJobs', 'move', 'decide', 'schedule', 'feedback', 'notes', 'correctAi'] },
  { id: 'manager', name: 'Hiring manager', permissions: ['view', 'editJobs', 'approveJobs', 'move', 'decide', 'feedback', 'notes', 'correctAi'] },
  { id: 'interviewer', name: 'Interviewer', permissions: ['view', 'feedback', 'notes'] },
  { id: 'viewer', name: 'Read-only observer', permissions: ['view'] },
];
export const TEMPLATES = [
  { id: 't1', name: 'Recruiter conversation', duration: 30, competencies: ['Motivation for the role', 'Relevant experience', 'Working arrangements'], guide: 'Confirm the facts in the CV and answer questions about the role.' },
  { id: 't2', name: 'Technical interview', duration: 60, competencies: ['Problem solving', 'Technical depth', 'Explaining decisions'], guide: 'Use a work-sample problem from the job. Give every candidate the same one.' },
  { id: 't3', name: 'Hiring manager interview', duration: 45, competencies: ['Ownership of past work', 'Collaboration', 'Role knowledge'], guide: 'Ask for specific past examples and note the evidence.' },
  { id: 't4', name: 'Case discussion', duration: 60, competencies: ['Structured analysis', 'Commercial judgement', 'Communication of results'], guide: 'Send the case two days ahead. Score only the discussion.' },
  { id: 't5', name: 'Panel interview', duration: 60, competencies: ['Stakeholder work', 'Planning', 'Role knowledge'], guide: 'Agree beforehand who covers which competency.' },
];
export const DEFAULT_SETTINGS = {
  org: { name: COMPANY.name, language: 'English', careersEmail: 'careers@marenthal.example' },
  sla: { received: 3, recruiter: 5, manager: 6, interview: 12, assessment: 8, offer: 7 },
  allowStageSkips: true, confirmEveryMove: false, feedbackBeforeOffer: true, offerSignoffs: 2, jobApprovals: 1,
  thresholds: { low: 0.55, high: 0.75 },
  masking: { hideNames: false, hideContact: true, hideSensitive: true },
  minimisation: { matchingProfileOnly: true, skipPersonal: true, stripExports: true },
  notifications: { stageChanges: true, interviews: true, approvals: true, lowConfidence: true, privacy: true, digest: false },
  retention: { rejected: 6, pool: 24, audit: 36 },
  integrations: {},
  roles: ROLES,
};
export const INTEGRATIONS = [
  { id: 'personio', name: 'Personio', kind: 'HR system', status: 'Simulated', does: 'Create an employee record after a confirmed hire', payload: { event: 'candidate.hired', target: 'POST /employees', fields: ['name', 'department', 'office', 'start_date'] } },
  { id: 'workday', name: 'Workday', kind: 'HR system', status: 'Planned', does: 'Read approved headcount and position numbers', payload: { event: 'headcount.sync', target: 'GET positions', fields: ['position_id', 'cost_centre', 'approved_fte'] } },
  { id: 'sap', name: 'SAP SuccessFactors', kind: 'HR system', status: 'Planned', does: 'Exchange requisitions with the workforce plan', payload: { event: 'requisition.approved', target: 'JobRequisition', fields: ['title', 'department', 'office', 'target'] } },
  { id: 'outlook', name: 'Microsoft Outlook', kind: 'Calendar', status: 'Simulated', does: 'Read free/busy times and send interview invitations', payload: { event: 'interview.scheduled', target: 'calendar event', fields: ['start', 'end', 'panel', 'candidate_time_zone'] } },
  { id: 'linkedin', name: 'LinkedIn Recruiter', kind: 'Sourcing', status: 'Planned', does: 'Import profiles that a candidate chose to share', payload: { event: 'profile.shared', target: 'candidate import', fields: ['headline', 'skills', 'consent_reference'] } },
  { id: 'n8n', name: 'n8n', kind: 'Automation', status: 'Simulated', does: 'Send reminders and notify teams when a stage changes', payload: { event: 'application.stage_changed', target: 'webhook', fields: ['application_id', 'from', 'to', 'confirmed_by'] } },
];
