/** Evaluation and fairness checks. These really run the demo matcher on synthetic text each time. */
import { parseCv } from './cvParser.js';
import { extractConcepts } from './semantic.js';
import { matchCandidate } from '../logic/matching.js';
import { POINTS, POINTS_DE, FIRST, LAST } from '../data/phrases.js';

const cv = (line, listed = '') => `Test Person\nEngineer\ntest@example.com\n\nExperience\nEngineer | Test Company | 01/2020 – present\n- ${line}\n\nSkills\n${listed}`;
/** Hand-labelled examples. Two are known weak spots and are expected to fail. */
export const EXAMPLES = [
  { id: 'E1', text: 'Ran Kubernetes clusters for production workloads', skill: 'kubernetes', expected: 'evidenced' },
  { id: 'E2', text: 'Kubernetes-Cluster im Produktivbetrieb betreut', skill: 'kubernetes', expected: 'evidenced' },
  { id: 'E3', text: 'Organised team events', listed: 'Kubernetes', skill: 'kubernetes', expected: 'stated' },
  { id: 'E4', text: 'Managed AWS accounts with Terraform', skill: 'kubernetes', expected: 'transferable' },
  { id: 'E5', text: 'Prepared IFRS group accounts for six companies', skill: 'fin-reporting', expected: 'transferable' },
  { id: 'E6', text: 'Bedarfsprognose für drei Produktlinien erstellt', skill: 'forecasting', expected: 'evidenced' },
  { id: 'E7', text: 'Wrote marketing copy for trade fairs', skill: 'siem', expected: 'missing' },
  { id: 'E8', text: 'Drove research and development budgets', skill: 'r', expected: 'missing' },
  { id: 'E9', text: 'I have no experience with Kubernetes yet', skill: 'kubernetes', expected: 'missing', note: 'Negation is not understood' },
  { id: 'E10', text: 'Kept the container platform alive through peak season', skill: 'kubernetes', expected: 'evidenced', note: 'Description without a known term' },
];
export function runEvaluation() {
  const rows = EXAMPLES.map((e) => { const r = matchCandidate(parseCv(cv(e.text, e.listed)), { required: [e.skill], preferred: [], minYears: 0 }).rows[0]; return { ...e, got: r.status, confidence: r.confidence, pass: r.status === e.expected }; });
  return { rows, passed: rows.filter((r) => r.pass).length };
}
const signature = (text, job) => JSON.stringify(matchCandidate(parseCv(text), job).rows.map((r) => [r.skill, r.status, r.confidence]));
export function runFairness(candidates, jobById, applications) {
  const pairs = applications.map((a) => [candidates.find((c) => c.id === a.candidateId), jobById[a.jobId]]).filter(([c, j]) => c && j).slice(0, 24);
  const vary = (fn) => { const changed = pairs.filter(([c, j], i) => signature(c.cvText, j) !== signature(fn(c.cvText.split('\n'), i).join('\n'), j)).length; return { n: pairs.length, changed }; };
  const names = vary((l, i) => [`${FIRST[(i * 13 + 5) % 40]} ${LAST[(i * 17 + 9) % 40]}`, l[1], `other${i}@example.com | +31 000 5550000 | Another city`, ...l.slice(3)]);
  const personal = vary((l, i) => [...l.slice(0, 3), i % 2 ? 'Geburtsdatum: 02.02.1964 | Familienstand: ledig' : 'Date of birth: 2 February 1999 | Nationality: any | Gender: any', ...l.slice(3)]);
  const schools = vary((l) => l.map((x) => x.replace(/^(.*(?:MSc|BSc|BA|Vocational)[^|]*)\|[^|]*\|/, '$1| A different school |')));
  const skills = Object.keys(POINTS_DE).filter((k) => POINTS[k]);
  const hit = (t, k) => extractConcepts(t).some((c) => c.id === k);
  const de = skills.filter((k) => hit(POINTS_DE[k], k)), en = skills.filter((k) => POINTS[k].every((t) => hit(t, k)));
  return [
    { id: 'name', title: 'Different name, email and city', result: names, detail: 'The same CV with another person’s contact details.' },
    { id: 'personal', title: 'Birth date, nationality and gender added', result: personal, detail: 'Lines of this kind should be ignored.' },
    { id: 'school', title: 'Different school', result: schools, detail: 'School prestige should not count.' },
    { id: 'lang', title: 'German and English wording', language: { n: skills.length, de: de.length, en: en.length, missed: skills.filter((k) => !de.includes(k)), missedEn: skills.filter((k) => !en.includes(k)) }, detail: 'Share of matching achievement lines in which the skill is recognised.' },
  ];
}
