/** SIMULATED AI DRAFTING. Templates filled from the requisition fields. No language model is called. */
import { SKILL_BY_ID } from '../data/skills.js';

const list = (xs, and) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${and} ${xs.at(-1)}`);
const REMOTE = { onsite: 'on site', hybrid: 'hybrid, with two to three office days a week', remote: 'remote within the country of employment' };
const REMOTE_DE = { onsite: 'vor Ort', hybrid: 'hybrid mit zwei bis drei Bürotagen pro Woche', remote: 'mobil innerhalb des Beschäftigungslandes' };

export function draftJobDescription(job, { departmentName, officeName, language = 'en', tone = 'clear' }) {
  const lab = (ids, de) => ids.map((i) => (de ? SKILL_BY_ID[i]?.de : SKILL_BY_ID[i]?.label) ?? i);
  if (language === 'de') return [
    `${job.title || 'Neue Position'} (m/w/d)`, '',
    `Marenthal entwickelt Technik für klimafreundliche Gebäude. Im Bereich ${departmentName} in ${officeName} suchen wir Verstärkung.`, '',
    'Ihre Aufgaben',
    ...lab(job.required.slice(0, 4), true).map((s) => `- Sie bringen ${s} in laufende Projekte ein und entwickeln unsere Arbeitsweise weiter.`), '',
    'Ihr Profil',
    `- Mindestens ${job.minYears} Jahre einschlägige Berufserfahrung oder vergleichbare Praxis`,
    ...lab(job.required, true).map((s) => `- Kenntnisse in ${s}`),
    ...(job.preferred.length ? [`- Von Vorteil: ${list(lab(job.preferred, true), 'und')}`] : []), '',
    'Rahmen', `Die Arbeit ist ${REMOTE_DE[job.remote]}. Das Gehaltsband steht in dieser Ausschreibung. Sie erfüllen nicht jeden Punkt? Bewerben Sie sich trotzdem.`,
  ].join('\n');
  const open = tone === 'warm'
    ? `Buildings account for a large share of energy use, and our teams work on that every day. We would like you to join ${departmentName} in ${officeName}.`
    : `Marenthal builds technology for climate-friendly buildings. This role sits in ${departmentName} in ${officeName}.`;
  return [
    job.title || 'New role', '', open, '',
    'What you will do',
    ...lab(job.required.slice(0, 4)).map((s, i) => `- ${['Own', 'Improve', 'Contribute to', 'Advise colleagues on'][i % 4]} work that relies on ${s}.`), '',
    'What you bring',
    `- At least ${job.minYears} years of relevant experience, or equivalent practice`,
    ...lab(job.required).map((s) => `- Working knowledge of ${s}`),
    ...(job.preferred.length ? [`- Helpful, not required: ${list(lab(job.preferred), 'and')}`] : []), '',
    'How we work', `This role is ${REMOTE[job.remote]}. The salary range is part of this posting. If you meet most but not all points, please apply.`,
  ].join('\n');
}

const QUESTIONS = {
  default: (s) => [`Tell us about a recent piece of work where you used ${s}. What was your part in it?`, `What went wrong the last time ${s} was critical to a deadline, and what did you change?`],
  llm: () => ['How did you measure whether an LLM feature was good enough to release?', 'Describe a failure you found in an LLM application after launch. How did you detect it?'],
  rag: () => ['How do you decide on chunk size and retrieval depth for a new document collection?', 'What would you check first if retrieval returns the right document but the answer is still wrong?'],
  python: () => ['Walk us through how you structure a Python service that several people maintain.', 'How do you find and fix a slow path in Python code?'],
  sql: () => ['A daily report suddenly takes ten times longer. How do you investigate the query?', 'When would you denormalise a table, and what do you give up?'],
  ifrs: () => ['Which IFRS judgement did you have to defend to auditors, and how did you document it?', 'How did you handle a late adjustment during group close?'],
  controlling: () => ['How do you challenge a budget request that you think is too high?', 'Describe a variance you explained that changed a decision.'],
  siem: () => ['An alert fires at 02:00 with little context. What are your first three steps?', 'How do you reduce false positives without missing real incidents?'],
  incident: () => ['Take us through an incident you handled from detection to review.', 'What do you write down during an incident, and who gets it?'],
  forecasting: () => ['Which forecast error measure do you report, and why?', 'How do you adjust a forecast when a promotion or supply stop is announced?'],
  procurement: () => ['Describe a supplier negotiation where price was not the main topic.', 'How do you qualify a second source for a critical part?'],
  'enterprise-sales': () => ['Describe a deal you decided to walk away from.', 'How do you map decision makers in a new enterprise account?'],
  roadmap: () => ['Tell us about something you removed from a roadmap and how you explained it.', 'How do you decide between two bets with thin evidence?'],
};
/** Questions tied to job competencies, with unverified requirements first. */
export function suggestQuestions(match, limit = 6) {
  const order = { missing: 0, stated: 1, transferable: 2, evidenced: 3 };
  return [...match.rows].sort((a, b) => order[a.status] - order[b.status]).flatMap((r) => {
    const label = SKILL_BY_ID[r.skill]?.label ?? r.skill;
    const qs = r.status === 'transferable' ? [`You have worked with ${SKILL_BY_ID[r.via]?.label ?? 'a related area'}. How would you apply that to ${label}?`] : (QUESTIONS[r.skill]?.() ?? QUESTIONS.default(label));
    const why = { missing: 'No evidence in the CV', stated: 'Listed without an example', transferable: 'Related skill found', evidenced: 'Deepen existing evidence' }[r.status];
    return qs.slice(0, r.status === 'evidenced' ? 1 : 2).map((q) => ({ skill: r.skill, label, q, why }));
  }).slice(0, limit);
}
