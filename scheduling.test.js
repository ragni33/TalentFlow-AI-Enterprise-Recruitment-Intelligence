import { describe, expect, it } from 'vitest';
import { findConflicts, isAvailable, suggestSlots } from '../src/logic/scheduling.js';
import { partsIn, zonedToUtc } from '../src/logic/time.js';

const users = [{ id: 'b', name: 'Berlin Person', city: 'Berlin', tz: 'Europe/Berlin' }, { id: 'l', name: 'London Person', city: 'London', tz: 'Europe/London' }];
const candidate = { id: 'c1', tz: 'Europe/Berlin', availability: [1, 2, 3, 4, 5].map((day) => ({ day, from: '09:00', to: '17:00' })) };
const at = zonedToUtc('2027-01-11', '08:00', 'Europe/Berlin');
const booked = { id: 'i1', candidateId: 'c9', start: zonedToUtc('2027-01-12', '10:00', 'Europe/Berlin'), duration: 60, panel: ['b'], status: 'scheduled' };
const check = (o, interviews = [booked]) => findConflicts({ candidateId: 'c1', duration: 60, panel: ['b'], ...o }, { interviews, users, candidate, at });
const berlin = (d, t) => zonedToUtc(d, t, 'Europe/Berlin');

describe('interview conflicts', () => {
  it('blocks a double-booked interviewer', () => { expect(check({ start: berlin('2027-01-12', '10:30') })[0]).toMatchObject({ level: 'block', type: 'interviewer' }); });
  it('allows back-to-back interviews', () => { expect(check({ start: berlin('2027-01-12', '11:00') })).toEqual([]); });
  it('ignores cancelled interviews and the one being moved', () => { expect(check({ start: berlin('2027-01-12', '10:00') }, [{ ...booked, status: 'cancelled' }])).toEqual([]); expect(check({ id: 'i1', start: berlin('2027-01-12', '10:30') })).toEqual([]); });
  it('blocks a double-booked candidate', () => { expect(check({ candidateId: 'c9', panel: ['l'], start: berlin('2027-01-12', '10:30') }).some((x) => x.type === 'candidate')).toBe(true); });
  it('blocks past times and an empty panel', () => { expect(check({ start: at - 1 }).some((x) => x.type === 'past')).toBe(true); expect(check({ start: berlin('2027-01-13', '10:00'), panel: [] })[0].type).toBe('panel'); });
  it('warns about working hours in the interviewer’s own zone', () => { const w = check({ start: berlin('2027-01-13', '09:30'), panel: ['l'] }); expect(w).toHaveLength(1); expect(w[0]).toMatchObject({ level: 'warn', type: 'hours' }); expect(w[0].message).toContain('08:30'); });
  it('warns when the candidate did not offer the time', () => { expect(isAvailable({ ...candidate, availability: [{ day: 3, from: '09:00', to: '10:00' }] }, berlin('2027-01-13', '09:30'), 60)).toBe(false); });
  it('suggests only free times', () => { const s = suggestSlots({ candidate, panel: ['b', 'l'], duration: 60, interviews: [booked], users, from: at }); expect(s).toHaveLength(3); for (const start of s) expect(check({ start, panel: ['b', 'l'] })).toEqual([]); });
});
describe('time zones', () => {
  it('handles winter and summer time', () => { expect(new Date(berlin('2027-01-11', '10:00')).toISOString()).toBe('2027-01-11T09:00:00.000Z'); expect(new Date(berlin('2027-07-12', '10:00')).toISOString()).toBe('2027-07-12T08:00:00.000Z'); });
  it('is correct on the day the clock changes', () => { expect(partsIn(berlin('2027-03-28', '10:00'), 'Europe/Berlin').time).toBe('10:00'); });
});
