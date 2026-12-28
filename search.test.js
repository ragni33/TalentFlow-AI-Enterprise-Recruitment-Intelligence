import { describe, expect, it } from 'vitest';
import { filterCandidates, filterJobs, sortBy, textMatch } from '../src/logic/search.js';
import { createSeed } from '../src/data/seed.js';

const cands = [{ name: 'Ana Müller', headline: 'Engineer', city: 'Berlin', skills: ['python', 'sql'], years: 6, lang: 'de', stage: 'offer', department: 'ai' }, { name: 'Bo Lind', headline: 'Analyst', city: 'London', skills: ['sql'], years: 2, lang: 'en', stage: 'received', department: 'fin' }];
describe('search and filtering', () => {
  it('ignores case, accents and word order', () => { expect(textMatch('muller ANA', 'Ana Müller')).toBe(true); expect(textMatch('ana x', 'Ana Müller')).toBe(false); });
  it('needs all skills or any skill', () => { expect(filterCandidates(cands, { skills: ['python', 'sql'], skillMode: 'all' })).toHaveLength(1); expect(filterCandidates(cands, { skills: ['python', 'sql'], skillMode: 'any' })).toHaveLength(2); });
  it('combines filters', () => { expect(filterCandidates(cands, { language: 'de', minYears: 5, stage: 'offer' })).toHaveLength(1); expect(filterCandidates(cands, { language: 'de', minYears: 7 })).toHaveLength(0); expect(filterCandidates(cands, {})).toHaveLength(2); });
  it('filters and sorts requisitions', () => { const { jobs } = createSeed(); expect(filterJobs(jobs, { status: 'open', department: 'sec' }).map((j) => j.id)).toEqual(['REQ-1050', 'REQ-1051']); expect(sortBy(jobs, 'openedAt', 'desc')[0].id).toBe('REQ-1055'); });
});
describe('synthetic data', () => {
  const s = createSeed();
  it('is the same on every run', () => { expect(JSON.stringify(createSeed())).toBe(JSON.stringify(s)); });
  it('is consistent', () => { for (const a of s.applications) { expect(s.candidates.some((c) => c.id === a.candidateId)).toBe(true); expect(s.jobs.some((j) => j.id === a.jobId)).toBe(true); expect(a.history.at(-1).stage).toBe(a.stage); expect(a.appliedAt).toBeLessThanOrEqual(a.stageSince); } expect(new Set(s.candidates.map((c) => c.name)).size).toBe(s.candidates.length); });
  it('uses reserved example addresses only', () => { for (const c of s.candidates) expect(c.email).toMatch(/@example\.com$/); });
});
