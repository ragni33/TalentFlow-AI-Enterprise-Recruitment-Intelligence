import { describe, expect, it } from 'vitest';
import { adminSavings, funnel, interviewToOffer, median, offerAcceptance, recruiterWorkload, skillGaps, sourceEffectiveness, timeToHire, toLedgerRow, vacancyAging } from '../src/logic/analytics.js';
import { forecast } from '../src/ai/forecast.js';
import { DAY } from '../src/logic/time.js';

const row = (o) => ({ department: 'ai', office: 'ber', source: 'Referral', month: '2026-01', reached: 0, offer: false, accepted: null, hired: false, days: null, ...o });
const rows = [row({}), row({ reached: 3 }), row({ reached: 5, offer: true, accepted: true, hired: true, days: 30 }), row({ reached: 5, offer: true, accepted: false, source: 'Agency' }), row({ reached: 5, offer: true, accepted: null, source: 'Agency' }), row({ reached: 5, offer: true, accepted: true, hired: true, days: 50 })];
describe('recruitment analytics', () => {
  it('builds a funnel that never widens', () => { const f = funnel(rows); expect(f.map((s) => s.count)).toEqual([6, 5, 5, 5, 4, 4, 2]); expect(f[6].fromPrevious).toBe(0.5); expect(f[6].fromStart).toBeCloseTo(1 / 3); });
  it('leaves open offers out of the acceptance rate', () => { expect(offerAcceptance(rows)).toEqual({ rate: 2 / 3, accepted: 2, decided: 3 }); });
  it('averages time to hire over hires only', () => { expect(timeToHire(rows)).toEqual({ mean: 40, median: 40, n: 2 }); });
  it('calculates interview to offer', () => { expect(interviewToOffer(rows)).toEqual({ rate: 0.8, interviews: 5, offers: 4 }); });
  it('compares sources', () => { const s = sourceEffectiveness(rows); expect(s[0]).toMatchObject({ source: 'Referral', applications: 4, hire: 0.5 }); });
  it('returns zero instead of dividing by zero', () => { expect(offerAcceptance([]).rate).toBe(0); expect(timeToHire([]).mean).toBe(0); expect(funnel([])[3].fromStart).toBe(0); expect(median([])).toBe(0); });
  it('turns a live application into a ledger row', () => { const a = { id: 'A', appliedAt: 0, stage: 'hired', stageSince: 20 * DAY, source: 'x', history: ['received', 'recruiter', 'manager', 'interview', 'assessment', 'offer', 'hired'].map((stage) => ({ stage })) }; expect(toLedgerRow(a, { department: 'ai', office: 'ber' })).toMatchObject({ hired: true, offer: true, days: 20 }); expect(toLedgerRow({ ...a, stage: 'closed', history: [{ stage: 'received' }, { stage: 'closed' }] }, { department: 'ai', office: 'ber' })).toMatchObject({ reached: 0, hired: false, accepted: null }); });
  it('ages open vacancies only', () => { expect(vacancyAging([{ id: 1, status: 'open', openedAt: 0 }, { id: 2, status: 'closed', openedAt: 0 }], 9 * DAY)).toMatchObject([{ id: 1, days: 9 }]); });
  it('counts active work per recruiter', () => { const w = recruiterWorkload([{ id: 1, recruiterId: 'u', stage: 'offer' }, { id: 2, recruiterId: 'u', stage: 'closed' }], [{ id: 'u', name: 'U' }], [], 0); expect(w[0].active).toBe(1); });
  it('compares needed and available skills', () => { expect(skillGaps([{ status: 'open', required: ['sql'], target: 3, hired: 1 }, { status: 'draft', required: ['sql'], target: 9, hired: 0 }], [{ skills: ['sql'] }])).toEqual([{ skill: 'sql', need: 2, have: 1, gap: 1 }]); });
  it('adds up the time estimate', () => { expect(adminSavings({ cvs: 60 }, { cvs: 10 }).hours).toBe(10); });
  it('widens the forecast band over time and stays above zero', () => { const f = forecast([10, 14, 11, 15, 13, 17], 4); expect(f).toHaveLength(4); expect(f[3].high - f[3].low).toBeGreaterThan(f[0].high - f[0].low); expect(Math.min(...forecast([5, 3, 1, 0], 6).map((x) => x.low))).toBeGreaterThanOrEqual(0); });
});
