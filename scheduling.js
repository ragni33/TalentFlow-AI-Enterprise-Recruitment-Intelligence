import { partsIn, toMinutes, fmtTime, fmtDay } from './time.js';

const overlaps = (a, b) => a.start < b.start + b.duration * 60000 && b.start < a.start + a.duration * 60000;
const live = (i) => i.status === 'scheduled';

/**
 * Check a proposed interview. Returns blocking conflicts and warnings, never changes data.
 * proposal: { id?, candidateId, start (UTC ms), duration (min), panel: [userId] }
 */
export function findConflicts(proposal, { interviews, users, candidate, at = 0, maxPerDay = 3 }) {
  const out = [];
  const others = interviews.filter((i) => live(i) && i.id !== proposal.id);
  if (!proposal.panel.length) out.push({ level: 'block', type: 'panel', message: 'Choose at least one interviewer.' });
  if (proposal.start <= at) out.push({ level: 'block', type: 'past', message: 'The start time is in the past.' });

  for (const i of others.filter((i) => i.candidateId === proposal.candidateId && overlaps(i, proposal)))
    out.push({ level: 'block', type: 'candidate', message: `The candidate already has an interview at ${fmtTime(i.start, candidate?.tz)}.` });

  for (const id of proposal.panel) {
    const u = users.find((x) => x.id === id);
    if (!u) continue;
    const mine = others.filter((i) => i.panel.includes(id));
    const clash = mine.find((i) => overlaps(i, proposal));
    if (clash) out.push({ level: 'block', type: 'interviewer', message: `${u.name} is already interviewing at ${fmtTime(clash.start, u.tz)} (${u.city} time).` });
    const p = partsIn(proposal.start, u.tz);
    const end = p.minutes + proposal.duration;
    if (p.weekday === 0 || p.weekday === 6 || p.minutes < 9 * 60 || end > 17 * 60 + 30)
      out.push({ level: 'warn', type: 'hours', message: `${p.time} is outside working hours for ${u.name} in ${u.city}.` });
    const sameDay = mine.filter((i) => partsIn(i.start, u.tz).date === p.date).length;
    if (sameDay >= maxPerDay) out.push({ level: 'warn', type: 'load', message: `${u.name} already has ${sameDay} interviews on ${fmtDay(proposal.start, u.tz)}.` });
  }

  if (candidate && !isAvailable(candidate, proposal.start, proposal.duration))
    out.push({ level: 'warn', type: 'availability', message: `${fmtTime(proposal.start, candidate.tz)} (candidate time) is outside the times the candidate offered.` });
  return out;
}

export function isAvailable(candidate, start, duration) {
  const p = partsIn(start, candidate.tz);
  return candidate.availability.some((w) => w.day === p.weekday && toMinutes(w.from) <= p.minutes && p.minutes + duration <= toMinutes(w.to));
}

/** First conflict-free slots, in half-hour steps, over the next working days. */
export function suggestSlots({ candidate, panel, duration, interviews, users, from, count = 3 }) {
  const slots = [];
  const step = 30 * 60000;
  let t = Math.ceil((from + 3 * 3600000) / step) * step;
  for (let n = 0; n < 48 * 14 && slots.length < count; n++, t += step) {
    if (slots.length && t - slots[slots.length - 1] < 3 * 3600000) continue;
    if (!findConflicts({ candidateId: candidate.id, start: t, duration, panel }, { interviews, users, candidate, at: from }).length) slots.push(t);
  }
  return slots;
}
