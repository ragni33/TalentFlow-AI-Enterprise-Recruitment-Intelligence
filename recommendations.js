/** SIMULATED operational recommendations. Rules over live demo data. They describe process work, never people to hire or reject. */
import { detectBottlenecks, stageLabel, ACTIVE_STAGES } from '../logic/pipeline.js';
import { DAY, daysBetween, fmtDate } from '../logic/time.js';

export function buildRecommendations({ applications, jobs, interviews, candidates, settings, scorecards }, at) {
  const out = [];
  for (const b of detectBottlenecks(applications, settings.sla, at).filter((x) => x.bottleneck).sort((a, c) => c.median / c.target - a.median / a.target).slice(0, 2))
    out.push({ id: `bottleneck-${b.stage}`, title: `${b.stage === 'received' ? 'New applications wait' : `${stageLabel(b.stage)} takes`} longer than planned`, detail: `Half of the ${b.count} people there have waited ${Math.round(b.median)} days or more. The target is ${b.target}.`, basis: `${b.overdue} applications past target, measured from stage dates`, confidence: 0.9, action: 'Open the stage', to: { screen: 'pipeline', focus: b.stage } });
  const late = interviews.filter((i) => i.status === 'scheduled' && i.start < at && !scorecards.some((s) => s.interviewId === i.id));
  if (late.length) out.push({ id: 'feedback', title: `${late.length} past interview${late.length > 1 ? 's have' : ' has'} no scorecard`, detail: 'An offer needs written feedback first, so these candidates cannot move on.', basis: 'Interview end times compared with submitted scorecards', confidence: 0.95, action: 'Open interviews', to: { screen: 'interviews', focus: 'feedback' } });
  const quiet = jobs.filter((j) => j.status === 'open' && j.hired < j.target).map((j) => ({ j, n: applications.filter((a) => a.jobId === j.id && ACTIVE_STAGES.includes(a.stage)).length, d: daysBetween(j.openedAt, at) })).filter((x) => x.d > 60 && x.n < 7).sort((a, b) => b.d - a.d)[0];
  if (quiet) out.push({ id: `aging-${quiet.j.id}`, title: `${quiet.j.title} has been open for ${quiet.d} days`, detail: `Only ${quiet.n} people are in process. Check past applicants who agreed to be contacted.`, basis: 'Opening date and active application count', confidence: 0.6, action: 'Search the talent pool', to: { screen: 'talent', query: quiet.j.required } });
  const expiring = candidates.filter((c) => c.consent.status === 'active' && c.consent.until - at < 30 * DAY && c.consent.until > at);
  if (expiring.length) out.push({ id: 'consent', title: `Consent ends soon for ${expiring.length} ${expiring.length > 1 ? 'people' : 'person'}`, detail: `The first ends on ${fmtDate(Math.min(...expiring.map((c) => c.consent.until)))}. Renew it or let the records be deleted.`, basis: 'Consent end dates', confidence: 0.98, action: 'Review consent', to: { screen: 'governance', focus: 'privacy' } });
  const drafts = jobs.filter((j) => j.approval.status === 'pending');
  if (drafts.length) out.push({ id: 'approval', title: `${drafts.length} requisition${drafts.length > 1 ? 's wait' : ' waits'} for approval`, detail: `${drafts[0].title} was submitted on ${fmtDate(drafts[0].approval.submittedAt)}.`, basis: 'Approval status', confidence: 0.99, action: 'Review requisition', to: { screen: 'jobs', id: drafts[0].id } });
  return out;
}
