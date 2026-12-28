/**
 * Candidate-to-role evidence comparison. Advisory only.
 * Input is limited to explicit job requirements and professional CV sections. Name, photo, age, gender,
 * nationality, address and school names are never read. The output has no hire or reject field and no rank.
 */
import { extractConcepts, similarity } from '../ai/semantic.js';
import { yearsOf, totalYears } from '../ai/cvParser.js';

export const STATUS = {
  evidenced: { label: 'Evidenced', help: 'Shown in dated work experience or a certificate' },
  stated: { label: 'Stated', help: 'Listed by the candidate, not yet verified' },
  transferable: { label: 'Transferable', help: 'A related skill was found instead' },
  missing: { label: 'Not found', help: 'No evidence in the CV. Ask the candidate.' },
};
const clamp = (x) => Math.max(0, Math.min(1, x));

/** Every place in the CV that supports a concept. */
export function evidenceIndex(parsed) {
  const idx = {};
  const add = (id, e) => { (idx[id] ||= []).push(e); };
  for (const job of parsed.experience)
    for (const p of [{ value: job.title, line: job.line }, ...job.points])
      for (const c of extractConcepts(p.value)) add(c.id, { kind: 'experience', text: p.value, line: p.line, years: yearsOf(job), current: job.current, where: `${job.title}, ${job.company}`, term: c.term });
  for (const x of parsed.certifications) for (const c of extractConcepts(x.value)) add(c.id, { kind: 'certificate', text: x.value, line: x.line, years: 0, where: 'Certificate', term: c.term });
  for (const x of parsed.projects) for (const c of extractConcepts(x.value)) add(c.id, { kind: 'project', text: x.value, line: x.line, years: 0, where: 'Project', term: c.term });
  for (const x of parsed.languages) for (const c of extractConcepts(x.value)) add(c.id, { kind: 'language', text: x.value, line: x.line, years: 0, where: 'Languages', term: c.term });
  for (const x of parsed.skills) add(x.id, { kind: 'listed', text: x.term, line: x.line, years: 0, where: 'Skills list', term: x.term });
  return idx;
}

function assess(req, idx, { transferMin = 0.55 } = {}) {
  const all = idx[req.skill] ?? [];
  const strong = all.filter((e) => e.kind === 'experience' || e.kind === 'certificate');
  if (strong.length) {
    const exp = strong.filter((e) => e.kind === 'experience');
    const years = exp.length ? Math.max(...exp.map((e) => e.years)) : 0;
    const confidence = clamp(0.72 + Math.min(exp.length, 3) * 0.06 + (exp.some((e) => e.current) ? 0.08 : 0));
    return { status: 'evidenced', confidence, evidence: strong, years, why: exp.length ? `Named in ${exp.length} line${exp.length > 1 ? 's' : ''} of dated work experience.` : 'Named in a certificate, without work experience to support it.' };
  }
  if (all.length) {
    const project = all.some((e) => e.kind === 'project');
    return { status: 'stated', confidence: project ? 0.6 : 0.5, evidence: all, years: 0, why: project ? 'Appears in a project, with no dated work experience.' : all[0].kind === 'language' ? 'Self-reported language level. Confirm in conversation.' : 'Appears only in the skills list. The CV gives no example of use.' };
  }
  let best = null;
  for (const id of Object.keys(idx)) {
    const sim = similarity(req.skill, id);
    if (sim >= transferMin && (!best || sim > best.sim)) best = { id, sim };
  }
  if (best) return { status: 'transferable', confidence: clamp(best.sim * 0.75), evidence: idx[best.id], via: best.id, similarity: best.sim, years: 0, why: 'The exact skill is not named. A related skill is, and it may transfer.' };
  return { status: 'missing', confidence: 0.35, evidence: [], years: 0, why: 'Nothing in the CV mentions this. That can mean it is missing, or that it was left out.' };
}

/** corrections: { [skillId]: { status, note, by, at } } recorded by a reviewer. They always win. */
export function matchCandidate(parsed, job, corrections = {}, options = {}) {
  const idx = evidenceIndex(parsed);
  const rows = [
    ...job.required.map((r) => ({ skill: r, level: 'required' })),
    ...job.preferred.map((r) => ({ skill: r, level: 'preferred' })),
  ].map((req) => {
    const ai = assess(req, idx, options);
    const c = corrections[req.skill];
    return { ...req, ...ai, aiStatus: ai.status, status: c?.status ?? ai.status, correction: c ?? null };
  });
  const count = (level, sts) => rows.filter((r) => r.level === level && sts.includes(r.status)).length;
  const years = totalYears(parsed);
  const open = rows.filter((r) => !r.correction && (r.status === 'missing' || r.status === 'stated'));
  return {
    rows,
    requiredTotal: job.required.length,
    requiredEvidenced: count('required', ['evidenced']),
    requiredSupported: count('required', ['evidenced', 'stated', 'transferable']),
    preferredTotal: job.preferred.length,
    preferredEvidenced: count('preferred', ['evidenced']),
    confidence: rows.length ? rows.reduce((t, r) => t + (r.correction ? 1 : r.confidence), 0) / rows.length : 0,
    experience: { years, needed: job.minYears, status: years >= job.minYears ? 'evidenced' : 'missing' },
    toVerify: open.map((r) => r.skill),
    advisory: true,
  };
}
export const confidenceBand = (c, t) => (c >= t.high ? 'High' : c >= t.low ? 'Medium' : 'Low');
