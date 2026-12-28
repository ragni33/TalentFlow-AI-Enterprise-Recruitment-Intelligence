import { describe, expect, it } from 'vitest';
import { parseCv, totalYears } from '../src/ai/cvParser.js';
import { extractConcepts, semanticSearch, similarity } from '../src/ai/semantic.js';
import { matchCandidate, confidenceBand } from '../src/logic/matching.js';

const CV = `Test Person
Engineer
test@example.com

Experience
Engineer | Example Co | 01/2022 – present
- Wrote and maintained Python services
- Ran Elasticsearch for a catalogue
Developer | Other Co | 01/2019 – 01/2022
- Managed AWS accounts with Terraform

Skills
Python, Kubernetes

Languages
German C1`;
const job = { required: ['python', 'kubernetes', 'rag', 'siem'], preferred: ['german'], minYears: 5 };
const row = (m, s) => m.rows.find((r) => r.skill === s);

describe('skills matching', () => {
  const m = matchCandidate(parseCv(CV), job);
  it('marks a skill named in dated work as evidenced and links the CV line', () => {
    expect(row(m, 'python').status).toBe('evidenced');
    expect(CV.split('\n')[row(m, 'python').evidence[0].line - 1]).toContain('Python services');
  });
  it('keeps a skill that is only listed as stated, with lower confidence', () => {
    expect(row(m, 'kubernetes').status).toBe('stated');
    expect(row(m, 'kubernetes').confidence).toBeLessThan(row(m, 'python').confidence);
  });
  it('marks a related skill as transferable and names it', () => { expect(row(m, 'rag')).toMatchObject({ status: 'transferable', via: 'search-eng' }); });
  it('shows missing evidence instead of hiding it', () => { expect(row(m, 'siem').status).toBe('missing'); expect(m.toVerify).toContain('siem'); });
  it('never lets a language level count as verified', () => { expect(row(m, 'german').status).toBe('stated'); });
  it('counts coverage and experience', () => { expect(m).toMatchObject({ requiredTotal: 4, requiredEvidenced: 1, requiredSupported: 3 }); expect(m.experience).toMatchObject({ years: 8, status: 'evidenced' }); });
  it('returns no score, rank or decision', () => { for (const k of ['score', 'rank', 'decision', 'recommendation', 'reject']) expect(m).not.toHaveProperty(k); expect(m.advisory).toBe(true); });
  it('lets a human correction win and keeps the original suggestion', () => {
    const c = matchCandidate(parseCv(CV), job, { siem: { status: 'evidenced', note: 'Seen in a work sample' } });
    expect(row(c, 'siem')).toMatchObject({ status: 'evidenced', aiStatus: 'missing' }); expect(c.toVerify).not.toContain('siem');
  });
  it('ignores name and personal details', () => {
    const other = CV.replace('Test Person', 'Someone Else').replace('test@example.com', 'Date of birth: 1 January 1960 | Nationality: any');
    expect(matchCandidate(parseCv(other), job).rows.map((r) => [r.skill, r.status, r.confidence])).toEqual(m.rows.map((r) => [r.skill, r.status, r.confidence]));
  });
  it('sorts confidence into bands', () => { const t = { low: 0.55, high: 0.75 }; expect([0.8, 0.6, 0.3].map((c) => confidenceBand(c, t))).toEqual(['High', 'Medium', 'Low']); });
});
describe('semantic reader', () => {
  it('maps English and German wording to the same skill', () => { expect(extractConcepts('Bedarfsprognose erstellt')[0].id).toBe('forecasting'); expect(extractConcepts('demand planning')[0].id).toBe('forecasting'); });
  it('does not read the letter R inside other text', () => { expect(extractConcepts('research and R&D budgets').map((c) => c.id)).not.toContain('r'); expect(extractConcepts('Reports in R').map((c) => c.id)).toContain('r'); });
  it('is symmetric and bounded', () => { expect(similarity('llm', 'rag')).toBe(similarity('rag', 'llm')); expect(similarity('python', 'python')).toBe(1); expect(similarity('python', 'logistics')).toBe(0); });
  it('explains each search hit', () => { const { results } = semanticSearch('semantic search', [{ id: 'a', skills: ['search-eng'] }, { id: 'b', skills: ['logistics'] }]); expect(results).toHaveLength(1); expect(results[0].hits[0]).toMatchObject({ want: 'rag', via: 'search-eng' }); });
});
describe('CV reader', () => {
  it('skips personal details and records that it did', () => { const p = parseCv(`${CV}\nGeburtsdatum: 01.01.1980`); expect(p.skipped).toHaveLength(1); expect(JSON.stringify({ ...p, skipped: [] })).not.toContain('1980'); });
  it('reads German sections and dates', () => { const p = parseCv('Name\n\nBerufserfahrung\nController:in | Beispiel | 01/2020 – heute\n- Budgetplanung\n\nKenntnisse\nSAP'); expect(p.experience[0].current).toBe(true); expect(totalYears(p)).toBe(7); expect(p.skills[0].id).toBe('sap'); });
  it('warns about missing dates', () => { expect(parseCv('N\n\nExperience\nEngineer | Example Co\n- Work').warnings[0].message).toMatch(/Dates missing/); });
});
