/** Deterministic generator for all synthetic people, applications and history. Same output on every run. */
import { DEMO_NOW, DAY, zonedToUtc } from '../logic/time.js';
import { JOBS } from './jobs.js';
import { SKILL_BY_ID } from './skills.js';
import { POINTS, POINTS_DE, TITLES, EMPLOYERS, SCHOOLS, DEGREES, CERTS, PROJECTS, FIRST, LAST, CITIES } from './phrases.js';
import { parseCv } from '../ai/cvParser.js';
import { matchCandidate } from '../logic/matching.js';
import { STAGE_IDS, stageIndex } from '../logic/pipeline.js';
import { DEFAULT_SETTINGS, DEPARTMENTS, OFFICES, USERS } from './org.js';

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, xs) => xs[Math.floor(r() * xs.length)];
const shuffle = (r, xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const LANGS = new Set(['german', 'english', 'dutch']);
export const SOURCES = ['Career site', 'Employee referral', 'LinkedIn', 'Talent pool', 'Agency', 'University'];

const relatedOf = (id) => Object.entries(SKILL_BY_ID[id].related).filter(([k, v]) => v >= 0.55 && POINTS[k]).map(([k]) => k);

/** Build one CV as plain text lines, so that extraction and evidence links have a real source. */
function buildCv(r, { name, family, dept, city, lang, skillsWanted, archetype, n }) {
  const de = lang === 'de';
  const mix = { broad: [0.85, 0.08, 0.05], solid: [0.6, 0.2, 0.12], adjacent: [0.3, 0.12, 0.45], sparse: [0.35, 0.3, 0.05] }[archetype];
  const shown = [], listed = [];
  for (const s of skillsWanted.filter((x) => !LANGS.has(x))) {
    const x = r();
    if (x < mix[0]) shown.push(s);
    else if (x < mix[0] + mix[1]) listed.push(s);
    else if (x < mix[0] + mix[1] + mix[2]) { const rel = relatedOf(s).filter((k) => !skillsWanted.includes(k)); if (rel.length) shown.push(pick(r, rel)); }
  }
  if (!shown.length) shown.push(skillsWanted[0]);
  const jobs = archetype === 'sparse' ? 2 : 3;
  const titles = TITLES[family][de ? 1 : 0];
  const firms = shuffle(r, EMPLOYERS);
  let year = 2027, month = 1;
  const lines = [name, titles[0], `${name.toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').trim().replace(/\s+/g, '.')}@example.com | +${pick(r, [49, 44, 31])} ${100 + Math.floor(r() * 800)} 5550${100 + n} | ${city}`];
  if (n % 9 === 4) lines.push(de ? 'Geburtsdatum: 14.03.1988 | Familienstand: verheiratet' : 'Date of birth: 14 March 1988 | Nationality: withheld in this demo');
  if (n % 17 === 6) lines.push('[Photo removed]');
  const lead = [...new Set(shown)].slice(0, 2).map((s) => (de ? SKILL_BY_ID[s].de : SKILL_BY_ID[s].label));
  lines.push('', de ? 'Profil' : 'Profile', de ? `${titles[0]} mit Schwerpunkt ${lead.join(' und ')}. Ich arbeite gern mit Menschen, die Fragen stellen.` : `${titles[0]} with a focus on ${lead.join(' and ')}. ${pick(r, ['I like work that people use every day.', 'I explain my decisions and write them down.', 'Looking for a team that cares about climate and craft.', 'I enjoy turning messy problems into steady routines.'])}`);
  lines.push('', de ? 'Berufserfahrung' : 'Experience');
  const queue = shuffle(r, [...new Set(shown)]).flatMap((s, i) => (i < 3 && archetype === 'broad' && !de ? [s, s] : [s]));
  const used = {};
  for (let k = 0; k < jobs; k++) {
    const len = k === 0 ? 1.5 + r() * 3 : 1.5 + r() * 3.5;
    const m0 = year * 12 + month - Math.round(len * 12);
    const fy = Math.floor((m0 - 1) / 12), fm = ((m0 - 1) % 12) + 1;
    const p2 = (x) => String(x).padStart(2, '0');
    const period = k === 0 ? `${p2(fm)}/${fy} – ${de ? 'heute' : 'present'}` : `${p2(fm)}/${fy} – ${p2(month)}/${year}`;
    lines.push(`${titles[Math.min(k, titles.length - 1)]} | ${firms[k]}${archetype === 'sparse' && k === 1 ? '' : ` | ${period}`}`);
    for (const s of queue.filter((_, i) => i % jobs === k)) {
      const i = (used[s] = (used[s] ?? -1) + 1);
      lines.push(`- ${de ? POINTS_DE[s] ?? POINTS[s][0] : POINTS[s]?.[i % 2] ?? SKILL_BY_ID[s].label}`);
    }
    year = fy; month = fm;
  }
  lines.push('', de ? 'Ausbildung' : 'Education', `${pick(r, DEGREES[dept])} | ${pick(r, SCHOOLS)} | ${year - 4} – ${year}`);
  lines.push('', de ? 'Kenntnisse' : 'Skills', shuffle(r, [...new Set([...shown, ...listed])]).map((s) => (de ? SKILL_BY_ID[s].de : SKILL_BY_ID[s].label)).join(', '));
  if (r() < 0.45) lines.push('', de ? 'Zertifikate' : 'Certifications', `- ${pick(r, CERTS[dept])}`);
  if (r() < 0.5) lines.push('', de ? 'Projekte' : 'Projects', `- ${pick(r, PROJECTS[dept])}`);
  const wantsDe = skillsWanted.includes('german'), wantsNl = skillsWanted.includes('dutch');
  const ls = de ? [r() < 0.7 ? 'Deutsch (Muttersprache)' : 'Deutsch C1', r() < 0.8 ? 'Englisch C1' : 'Englisch B2'] : ['English C1', ...(wantsDe && r() < 0.65 ? [r() < 0.7 ? 'German C1' : 'German B1'] : []), ...(wantsNl && r() < 0.6 ? ['Dutch C1'] : [])];
  lines.push('', de ? 'Sprachen' : 'Languages', ls.join(', '));
  return lines.join('\n');
}

const STAGE_MIX = ['received', 'received', 'recruiter', 'recruiter', 'manager', 'manager', 'interview', 'interview', 'assessment', 'offer', 'closed'];
const NEXT = { received: 'Read the application', recruiter: 'Hold a first conversation', manager: 'Collect the manager’s view', interview: 'Complete interviews and scorecards', assessment: 'Discuss the work sample', offer: 'Agree start date and contract', hired: 'Prepare onboarding', closed: 'None' };

function candidateBase(r, n, { family, dept, skillsWanted, lang, type = 'external', late = false }) {
  const name = `${FIRST[(n * 7) % 40]} ${LAST[(n * 11 + Math.floor(n / 40) * 3) % 40]}`;
  const [city, tz] = lang === 'de' ? pick(r, [CITIES[0], CITIES[1], CITIES[4], CITIES[8]]) : pick(r, CITIES);
  const archetype = ['solid', 'broad', 'adjacent', 'solid', 'sparse', 'solid', 'adjacent', 'broad'][n % 8].replace(/adjacent|sparse/, (x) => (late ? 'solid' : x));
  const cvText = buildCv(r, { name, family, dept, city, lang, skillsWanted, archetype, n });
  const [, headline, contact] = cvText.split('\n');
  const [email, phone] = contact.split(' | ');
  const parsed = parseCv(cvText);
  const slots = shuffle(r, [1, 2, 3, 4, 5]).slice(0, 3).sort().map((day) => (r() < 0.5 ? { day, from: '09:00', to: '13:00' } : { day, from: '13:00', to: '17:00' }));
  return {
    id: `C-${2000 + n}`, name, headline, email, phone, city, tz, lang, type, department: dept, cvText, parsed,
    availability: slots, noticeWeeks: pick(r, [4, 4, 8, 12]), openTo: r() < 0.8,
    consent: { status: 'active', given: DEMO_NOW - Math.floor(20 + r() * 200) * DAY, until: DEMO_NOW + Math.floor(40 + r() * 500) * DAY, purposes: r() < 0.6 ? ['This application', 'Talent pool'] : ['This application'] },
    portfolio: r() < 0.4 ? { label: 'Portfolio (synthetic)', url: `portfolio.example/${2000 + n}` } : null,
    documents: [{ id: 'd1', name: lang === 'de' ? 'Lebenslauf.pdf' : 'CV.pdf', status: n % 3 ? 'reviewed' : 'new' }, ...(r() < 0.6 ? [{ id: 'd2', name: lang === 'de' ? 'Anschreiben.pdf' : 'Cover letter.pdf', status: 'new' }] : []), ...(r() < 0.3 ? [{ id: 'd3', name: lang === 'de' ? 'Arbeitszeugnis.pdf' : 'Reference.pdf', status: 'new' }] : [])],
    notes: [], messages: [], past: [],
  };
}

export function createSeed() {
  const r = rng(20270111);
  const candidates = [], applications = [], interviews = [], scorecards = [], audit = [];
  let n = 0;
  const jobPlan = JOBS.filter((x) => x.status === 'open').map((job) => [job, 5 + job.target + (job.id === 'REQ-1041' ? 2 : 0) - (['REQ-1051', 'REQ-1042'].includes(job.id) ? 1 : 0)]);

  for (const [job, count] of jobPlan) {
    const order = shuffle(r, STAGE_MIX);
    for (let k = 0; k < count; k++) {
      n++;
      const lang = job.language === 'de' || (job.required.includes('german') && r() < 0.5) || (job.preferred.includes('german') && r() < 0.2) ? 'de' : 'en';
      const family = job.id === 'REQ-1044' ? 'fe' : job.department;
      let stage = order[k % order.length];
      if (job.id === 'REQ-1043' && k === 0) stage = 'hired';
      const c = candidateBase(r, n, { family, dept: job.department, skillsWanted: [...job.required, ...job.preferred], lang, late: ['assessment', 'offer', 'hired'].includes(stage) });
      const total = stage === 'received' ? 0.3 + r() * 3.6 : 4 + stageIndex(stage === 'closed' ? 'recruiter' : stage) * 6 + Math.floor(r() * 8);
      const appliedAt = Math.max(job.openedAt + DAY, Math.round(DEMO_NOW - total * DAY - Math.floor(r() * 8) * 3600000));
      const path = stage === 'closed' ? ['received', 'recruiter', 'closed'] : STAGE_IDS.slice(0, stageIndex(stage) + 1);
      const wait = stage === 'received' ? DEMO_NOW - appliedAt : Math.min((DEMO_NOW - appliedAt) * 0.85, (stage === 'manager' ? 5 + r() * 9 : stage === 'assessment' ? 6 + r() * 7 : 0.5 + r() * 6) * DAY);
      const recruiter = USERS.find((u) => u.id === job.recruiterId);
      const span = DEMO_NOW - wait - appliedAt;
      const history = path.map((st, i) => ({ stage: st, at: Math.round(appliedAt + (path.length === 1 ? 0 : (span * i) / (path.length - 1))), by: i === 0 ? 'Career site' : recruiter.name, reason: st === 'closed' ? 'Candidate withdrew' : null }));
      const app = { id: `A-${3000 + n}`, candidateId: c.id, jobId: job.id, stage, stageSince: history.at(-1).at, appliedAt, source: pick(r, [SOURCES[0], SOURCES[0], SOURCES[2], SOURCES[2], SOURCES[1], SOURCES[3], SOURCES[4], SOURCES[5]]), recruiterId: job.recruiterId, nextAction: NEXT[stage], signoffs: ['offer', 'hired'].includes(stage) ? [job.managerId, 'u9'] : [], closeReason: stage === 'closed' ? 'Candidate withdrew' : null, history };
      if (stageIndex(stage) >= 1) c.notes.push({ id: `n${n}`, at: history[1].at, by: recruiter.name, text: pick(r, ['Clear about what they did themselves and what the team did. Ask for one more example.', 'Notice period could be shortened. Confirm salary range before the interview.', 'Prefers two office days. That fits the posting.', 'CV leaves a gap in the skills list. Raise it in the first conversation.']) });
      c.messages.push({ id: `m${n}`, at: appliedAt + 120000, dir: 'out', by: 'Automatic reply', subject: lang === 'de' ? 'Ihre Bewerbung ist angekommen' : 'We received your application', body: lang === 'de' ? `Vielen Dank für Ihre Bewerbung als ${job.title}. Ein Mensch liest jede Bewerbung. Sie hören innerhalb von zehn Tagen von uns.` : `Thank you for applying for ${job.title}. A person reads every application. You will hear from us within ten days.` });
      if (stageIndex(stage) >= 3 && stage !== 'closed') c.messages.push({ id: `m${n}b`, at: history[3].at, dir: 'in', by: c.name, subject: lang === 'de' ? 'Terminvorschläge' : 'Interview times', body: lang === 'de' ? 'Vielen Dank für die Einladung. Die genannten Zeiten passen gut.' : 'Thank you for the invitation. The times I shared still work for me.' });
      if (n % 6 === 0) c.past.push({ job: pick(r, ['Data Engineer', 'Service Planner', 'Junior Controller', 'Product Analyst', 'IT Support Engineer']), year: 2024 + (n % 2), outcome: 'Reached interview, position filled by another applicant' });
      candidates.push(c); applications.push(app);
    }
  }

  // Interviews: some done with scorecards, some done without, some upcoming this week and next.
  const slots = [['2027-01-11', '14:00'], ['2027-01-12', '10:00'], ['2027-01-12', '14:00'], ['2027-01-13', '09:30'], ['2027-01-13', '13:00'], ['2027-01-14', '10:30'], ['2027-01-14', '15:00'], ['2027-01-15', '11:00'], ['2027-01-18', '10:00'], ['2027-01-19', '14:00'], ['2027-01-20', '09:30'], ['2027-01-21', '13:30']];
  let s = 0, iv = 0;
  for (const app of applications.filter((a) => ['interview', 'assessment', 'offer', 'hired'].includes(a.stage))) {
    const job = JOBS.find((x) => x.id === app.jobId);
    const tz = OFFICES.find((o) => o.id === job.office).tz;
    const base = { appId: app.id, candidateId: app.candidateId, jobId: job.id, reminders: { candidate: true, panel: true, hoursBefore: 24 }, mode: 'Video call' };
    if (app.stage !== 'interview' || iv % 3 === 0) {
      iv++;
      let day = Math.min(app.stageSince, DEMO_NOW - 2 * DAY);
      while ([0, 6].includes(new Date(day).getUTCDay())) day -= DAY;
      const done = zonedToUtc(new Date(day).toISOString().slice(0, 10), '10:00', tz);
      const id = `I-${400 + iv}`;
      interviews.push({ ...base, id, start: done, duration: 60, templateId: 't3', panel: [job.managerId, 'u14'], status: 'scheduled' });
      if (app.stage !== 'interview') scorecards.push({ id: `S-${id}`, interviewId: id, appId: app.id, by: job.managerId, at: done + 2 * 3600000, ratings: { 'Ownership of past work': 3, Collaboration: iv % 2 ? 3 : 4, 'Role knowledge': iv % 3 ? 3 : 2 }, evidence: 'Described a project from start to finish and named their own part. Gave a clear example of a disagreement and how it was settled.', open: 'Confirm depth in one required skill during the work sample.' });
    }
    if (app.stage === 'interview' && s < slots.length) {
      iv++;
      const [d, t] = slots[s++];
      interviews.push({ ...base, id: `I-${400 + iv}`, start: zonedToUtc(d, t, tz), duration: s % 3 === 0 ? 45 : 60, templateId: ['t2', 't3', 't5'][s % 3], panel: [...new Set([job.managerId, ['u14', 'u15', 'u16'][s % 3]])], status: 'scheduled' });
    }
  }

  // Talent pool: internal colleagues and past applicants who are not in a current process.
  DEPARTMENTS.forEach((d) => {
    const ref = JOBS.filter((x) => x.department === d.id);
    for (let k = 0; k < 4; k++) {
      n++;
      const job = ref[k % ref.length];
      const internal = k < 2;
      const c = candidateBase(r, n, { family: d.id, dept: d.id, skillsWanted: [...job.required, ...job.preferred], lang: r() < 0.25 ? 'de' : 'en', type: internal ? 'internal' : 'community' });
      if (internal) { c.interest = pick(r, ['Open to a new team in the next six months', 'Would like a part-time project in another team', 'Interested in working from another office']); c.consent.purposes = ['Internal mobility']; }
      else c.past.push({ job: job.title, year: 2025 + (k % 2), outcome: k % 2 ? 'Reached final interview, position filled by another applicant' : 'Withdrew because of timing' });
      if (n % 13 === 0) c.consent = { ...c.consent, status: 'expired', until: DEMO_NOW - 12 * DAY };
      else if (n % 11 === 0) c.consent = { ...c.consent, until: DEMO_NOW + 18 * DAY };
      else if (!internal) c.consent.purposes = ['Talent pool'];
      candidates.push(c);
    }
  });

  const log = (daysAgo, actor, action, target, detail, kind) => audit.push({ id: `L-${audit.length + 1}`, at: DEMO_NOW - daysAgo * DAY - audit.length * 611000, actor, action, target, detail, kind });
  // One earlier correction, so that the review history starts with a real example.
  const people = Object.fromEntries(candidates.map((c) => [c.id, c]));
  const corrected = applications.filter((a) => a.jobId === 'REQ-1041').map((a) => ({ a, row: matchCandidate(people[a.candidateId].parsed, JOBS[0]).rows.find((q) => q.status === 'transferable') })).find((x) => x.row);
  const key = `${corrected.a.candidateId}|REQ-1041`;
  const corrections = { [key]: { [corrected.row.skill]: { status: 'evidenced', note: 'Explained a project in detail on the phone', kind: 'correct', by: 'Mirela Brandtner', at: DEMO_NOW - 0.4 * DAY } } };
  log(0.4, 'Mirela Brandtner', 'Corrected an AI suggestion', key.replace('|', ' / '), `${SKILL_BY_ID[corrected.row.skill].label}: Evidenced. Explained a project in detail on the phone`, 'ai');
  log(0.8, 'System', 'Generated evidence comparison', 'REQ-1041', 'Advisory output, simulated model v1.0', 'ai');
  log(1.6, 'Ragni Chawala', 'Changed a setting', 'Retention', 'Unsuccessful applications: 6 months', 'settings');
  log(3, 'Priyanka Oduya', 'Submitted a requisition', 'REQ-1055', 'Data Analyst, Service Operations', 'job');
  log(3.1, 'Henrike Lohmann', 'Viewed the fairness test', 'Governance', 'Name swap test, 24 synthetic pairs', 'privacy');
  log(23, 'Silke Hartungen', 'Approved a requisition', 'REQ-1047', 'FP&A Analyst', 'job');
  log(5.2, 'Leonhard Aigner', 'Renewed consent', 'C-2031', 'Talent pool, 12 months', 'privacy');

  for (const a of applications.filter((x) => x.stage === 'manager').slice(0, 6)) audit.push({ id: `L-${audit.length + 1}`, at: a.stageSince, actor: a.history.at(-1).by, action: 'Moved a candidate', target: a.id, detail: 'Recruiter review to Hiring manager review', kind: 'decision' });
  audit.sort((x, y) => y.at - x.at);

  return {
    version: 5, jobs: structuredClone(JOBS), candidates, applications, interviews, scorecards, audit,
    corrections, templates: null, settings: structuredClone(DEFAULT_SETTINGS), offices: structuredClone(OFFICES), departments: structuredClone(DEPARTMENTS), users: structuredClone(USERS),
    collections: [{ id: 'col1', name: 'Retrieval and search specialists', members: candidates.filter((c) => c.type === 'community' && c.department === 'ai').map((c) => c.id) }, { id: 'col2', name: 'Future security team', members: candidates.filter((c) => c.type !== 'external' && c.department === 'sec').map((c) => c.id) }],
    reminders: [{ id: 'r1', candidateId: candidates.find((c) => c.type === 'community').id, due: DEMO_NOW + 2 * DAY, text: 'Ask whether the timing is better now', done: false }],
    privacyRequests: [{ id: 'P-71', candidateId: candidates.filter((c) => c.type === 'community')[5].id, type: 'Deletion', received: DEMO_NOW - 6 * DAY, status: 'open' }, { id: 'P-72', candidateId: candidates.filter((c) => c.type === 'community')[9].id, type: 'Access', received: DEMO_NOW - 2 * DAY, status: 'open' }],
    reviews: {}, notifications: [
      { id: 'x1', at: DEMO_NOW - 2 * 3600000, text: 'REQ-1055 is waiting for approval', to: { screen: 'jobs', id: 'REQ-1055' }, read: false, kind: 'approvals' },
      { id: 'x2', at: DEMO_NOW - 5 * 3600000, text: 'A deletion request is due in 24 days', to: { screen: 'governance', focus: 'privacy' }, read: false, kind: 'privacy' },
      { id: 'x3', at: DEMO_NOW - 26 * 3600000, text: 'Two interviews are planned for tomorrow', to: { screen: 'interviews' }, read: true, kind: 'interviews' },
    ],
    role: 'admin',
  };
}

/** Closed applications of 2026: 1,480 anonymous rows without any personal data. Used only for analytics. */
export const MONTHS = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`);
export function createLedger() {
  const r = rng(4711);
  const weight = { ai: 1.3, swe: 1.5, ds: 1, fin: 0.9, ops: 0.8, pm: 0.7, sec: 0.8, sales: 1.1, sc: 0.9 };
  const officeOf = { ai: ['ber', 'ams'], swe: ['muc', 'ber'], ds: ['ams', 'lon'], fin: ['muc', 'lon'], ops: ['ber', 'muc'], pm: ['lon', 'ber'], sec: ['ber', 'ams'], sales: ['muc', 'ams'], sc: ['muc', 'ams'] };
  const quality = { 'Career site': 1, 'Employee referral': 1.55, LinkedIn: 0.85, 'Talent pool': 1.4, Agency: 1.15, University: 0.8 };
  const bag = Object.entries(weight).flatMap(([k, w]) => Array(Math.round(w * 10)).fill(k));
  const srcBag = [...Array(34).fill('Career site'), ...Array(30).fill('LinkedIn'), ...Array(12).fill('Employee referral'), ...Array(9).fill('Agency'), ...Array(8).fill('University'), ...Array(7).fill('Talent pool')];
  return Array.from({ length: 1480 }, (_, i) => {
    const department = pick(r, bag), source = pick(r, srcBag), m = Math.min(11, Math.floor(r() * 12)), q = quality[source];
    let reached = 0;
    for (const p of [0.72, 0.52, 0.62, 0.6, 0.55]) { if (r() < Math.min(0.95, p * (0.7 + q * 0.3))) reached++; else break; }
    const offer = reached >= 5, accepted = offer ? r() < 0.74 + m * 0.01 : null;
    const days = accepted ? Math.round(30 + r() * 26 - m * 0.9 + ({ ai: 9, sec: 10, sales: -5, fin: 2 }[department] ?? 0) + (source === 'Employee referral' ? -6 : 0)) : null;
    return { id: `H-${i}`, department, office: pick(r, officeOf[department]), source, month: MONTHS[m], reached, offer, accepted, hired: !!accepted, days, live: false, survey: r() < 0.3 ? { clarity: 3 + Math.round(r() * 2), speed: 2 + Math.round(r() * 2.4), respect: 3 + Math.round(r() * 2) } : null };
  });
}
