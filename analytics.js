import { stageIndex, ACTIVE_STAGES } from './pipeline.js';
import { DAY, daysBetween } from './time.js';

const pct = (a, b) => (b ? a / b : 0);
export const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const median = (xs) => { if (!xs.length) return 0; const a = [...xs].sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };

/** Turn a live application into the same row shape as the historical ledger. */
export function toLedgerRow(app, job) {
  const reached = Math.max(...app.history.map((h) => (h.stage === 'closed' ? 0 : stageIndex(h.stage))));
  const hired = app.stage === 'hired';
  const hiredAt = hired ? app.stageSince : null;
  return { id: app.id, department: job.department, office: job.office, source: app.source, appliedAt: app.appliedAt, month: new Date(app.appliedAt).toISOString().slice(0, 7), reached, offer: reached >= 5, accepted: hired ? true : app.stage === 'closed' && reached >= 5 ? false : null, hired, hiredAt, days: hired ? daysBetween(app.appliedAt, hiredAt) : null, live: true };
}
export function filterRows(rows, { department, office, from, source } = {}) {
  return rows.filter((r) => (!department || r.department === department) && (!office || r.office === office) && (!source || r.source === source) && (!from || r.month >= from));
}
/** People who reached each stage, with conversion from the stage before. */
export function funnel(rows) {
  const steps = [['received', 'Applications'], ['recruiter', 'Recruiter review'], ['manager', 'Manager review'], ['interview', 'Interview'], ['assessment', 'Assessment'], ['offer', 'Offer'], ['hired', 'Hired']];
  let prev = null;
  return steps.map(([id, label], i) => {
    const count = rows.filter((r) => (id === 'hired' ? r.hired : r.reached >= i)).length;
    const step = { id, label, count, fromPrevious: prev === null ? 1 : pct(count, prev), fromStart: 0 };
    prev = count;
    return step;
  }).map((s, _, a) => ({ ...s, fromStart: pct(s.count, a[0].count) }));
}
export const timeToHire = (rows) => { const d = rows.filter((r) => r.hired).map((r) => r.days); return { mean: mean(d), median: median(d), n: d.length }; };
/** Decided offers only: open offers are left out of the rate. */
export const offerAcceptance = (rows) => { const d = rows.filter((r) => r.offer && r.accepted !== null); const yes = d.filter((r) => r.accepted).length; return { rate: pct(yes, d.length), accepted: yes, decided: d.length }; };
export const interviewToOffer = (rows) => { const i = rows.filter((r) => r.reached >= 3).length; const o = rows.filter((r) => r.offer).length; return { rate: pct(o, i), interviews: i, offers: o }; };
export function monthly(rows, months, fn) { return months.map((m) => ({ month: m, value: fn(rows.filter((r) => r.month === m)) })); }
export function sourceEffectiveness(rows) {
  return [...new Set(rows.map((r) => r.source))].map((source) => {
    const r = rows.filter((x) => x.source === source);
    return { source, applications: r.length, manager: pct(r.filter((x) => x.reached >= 2).length, r.length), interview: pct(r.filter((x) => x.reached >= 3).length, r.length), offer: pct(r.filter((x) => x.offer).length, r.length), hire: pct(r.filter((x) => x.hired).length, r.length), hires: r.filter((x) => x.hired).length };
  }).sort((a, b) => b.hire - a.hire);
}
export const vacancyAging = (jobs, at) => jobs.filter((j) => j.status === 'open').map((j) => ({ id: j.id, title: j.title, department: j.department, days: daysBetween(j.openedAt, at) })).sort((a, b) => b.days - a.days);
export function recruiterWorkload(apps, recruiters, interviews, at) {
  return recruiters.map((r) => {
    const mine = apps.filter((a) => a.recruiterId === r.id && ACTIVE_STAGES.includes(a.stage));
    return { id: r.id, name: r.name, active: mine.length, byStage: ACTIVE_STAGES.map((s) => mine.filter((a) => a.stage === s).length), interviews: interviews.filter((i) => i.status === 'scheduled' && i.start >= at && i.start < at + 7 * DAY && mine.some((a) => a.id === i.appId)).length };
  });
}
/** Demand: open seats asking for a skill. Supply: internal people who have it. */
export function skillGaps(jobs, internal) {
  const demand = {};
  for (const j of jobs.filter((x) => x.status === 'open')) for (const s of j.required) demand[s] = (demand[s] || 0) + Math.max(0, j.target - j.hired);
  return Object.entries(demand).map(([skill, need]) => { const have = internal.filter((p) => p.skills.includes(skill)).length; return { skill, need, have, gap: need - have }; }).sort((a, b) => b.gap - a.gap || b.need - a.need);
}
/** Estimate, not a measurement: activity counts times assumed minutes saved for each task. */
export function adminSavings(counts, minutes) {
  const items = Object.keys(minutes).map((k) => ({ key: k, count: counts[k] ?? 0, minutes: minutes[k], hours: ((counts[k] ?? 0) * minutes[k]) / 60 }));
  return { items, hours: items.reduce((t, i) => t + i.hours, 0) };
}
