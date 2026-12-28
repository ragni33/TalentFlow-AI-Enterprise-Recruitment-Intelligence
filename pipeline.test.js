import { describe, expect, it } from 'vitest';
import { applyMove, detectBottlenecks, evaluateMove } from '../src/logic/pipeline.js';
import { DAY } from '../src/logic/time.js';

const settings = { allowStageSkips: true, confirmEveryMove: false, feedbackBeforeOffer: true, offerSignoffs: 2 };
const human = { type: 'human', name: 'Recruiter', permissions: ['move', 'decide'] };
const app = (stage, extra = {}) => ({ id: 'A-1', stage, stageSince: 0, signoffs: [], history: [{ stage: 'received', at: 0 }], ...extra });
const ctx = (o = {}) => ({ actor: human, settings, feedbackCount: 1, jobStatus: 'open', ...o });

describe('stage moves', () => {
  it('moves one stage and records who did it', () => { const n = applyMove(app('received'), 'recruiter', ctx(), { at: 5 }); expect(n).toMatchObject({ stage: 'recruiter', stageSince: 5 }); expect(n.history.at(-1)).toMatchObject({ stage: 'recruiter', by: 'Recruiter' }); });
  it('does not change the original record', () => { const a = app('received'); applyMove(a, 'recruiter', ctx(), { at: 5 }); expect(a.stage).toBe('received'); expect(a.history).toHaveLength(1); });
  it('allows a move back', () => { expect(evaluateMove(app('interview'), 'manager', ctx()).allowed).toBe(true); });
  it('needs a reason to skip stages, or blocks it by setting', () => { expect(evaluateMove(app('received'), 'interview', ctx())).toMatchObject({ allowed: true, requiresReason: true }); expect(evaluateMove(app('received'), 'interview', ctx({ settings: { ...settings, allowStageSkips: false } })).allowed).toBe(false); });
  it('blocks forward moves when the requisition is not open, but allows closing', () => { expect(evaluateMove(app('received'), 'recruiter', ctx({ jobStatus: 'paused' })).allowed).toBe(false); expect(evaluateMove(app('received'), 'closed', ctx({ jobStatus: 'paused' })).allowed).toBe(true); });
  it('hires only from the offer stage', () => { expect(evaluateMove(app('assessment'), 'hired', ctx()).allowed).toBe(false); expect(evaluateMove(app('offer'), 'hired', ctx()).allowed).toBe(true); });
});
describe('required human approval', () => {
  it('blocks every move by software, including rejection', () => { for (const to of ['recruiter', 'offer', 'hired', 'closed']) expect(evaluateMove(app('offer'), to, ctx({ actor: { type: 'ai', name: 'Matcher', permissions: ['move', 'decide'] } })).allowed).toBe(false); });
  it('needs confirmation and a reason to close', () => { expect(() => applyMove(app('recruiter'), 'closed', ctx(), { at: 1 })).toThrow(/confirm/); expect(() => applyMove(app('recruiter'), 'closed', ctx(), { at: 1, confirmed: true })).toThrow(/reason/); expect(applyMove(app('recruiter'), 'closed', ctx(), { at: 1, confirmed: true, reason: 'Candidate withdrew' }).closeReason).toBe('Candidate withdrew'); });
  it('needs a scorecard and named sign-offs before an offer', () => { expect(evaluateMove(app('assessment'), 'offer', ctx({ feedbackCount: 0, signoffs: ['a', 'b'] })).blockers[0]).toMatch(/scorecard/); expect(evaluateMove(app('assessment'), 'offer', ctx({ signoffs: ['a'] })).allowed).toBe(false); expect(evaluateMove(app('assessment'), 'offer', ctx({ signoffs: ['a', 'b'] })).allowed).toBe(true); });
  it('checks the permission of the role', () => { expect(evaluateMove(app('offer'), 'hired', ctx({ actor: { ...human, permissions: ['move'] } })).allowed).toBe(false); expect(evaluateMove(app('received'), 'recruiter', ctx({ actor: { ...human, permissions: [] } })).allowed).toBe(false); });
});
describe('bottlenecks', () => {
  const sla = { received: 3, recruiter: 5, manager: 6, interview: 12, assessment: 8, offer: 7 };
  it('needs three waiting people and a median above target', () => { const at = 20 * DAY; const mk = (n, d) => Array.from({ length: n }, () => app('manager', { stageSince: at - d * DAY })); const f = (xs) => detectBottlenecks(xs, sla, at).find((b) => b.stage === 'manager'); expect(f(mk(3, 9))).toMatchObject({ bottleneck: true, median: 9, overdue: 3 }); expect(f(mk(2, 9)).bottleneck).toBe(false); expect(f(mk(5, 6)).bottleneck).toBe(false); });
});
