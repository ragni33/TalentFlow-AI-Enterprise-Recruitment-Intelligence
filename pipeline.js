import { daysBetween } from './time.js';

export const STAGES = [
  { id: 'received', label: 'Application received', short: 'Received' },
  { id: 'recruiter', label: 'Recruiter review', short: 'Recruiter' },
  { id: 'manager', label: 'Hiring manager review', short: 'Manager' },
  { id: 'interview', label: 'Interview', short: 'Interview' },
  { id: 'assessment', label: 'Assessment', short: 'Assessment' },
  { id: 'offer', label: 'Offer', short: 'Offer' },
  { id: 'hired', label: 'Hired', short: 'Hired' },
  { id: 'closed', label: 'Closed', short: 'Closed' },
];
export const STAGE_IDS = STAGES.map((s) => s.id);
export const stageLabel = (id) => STAGES.find((s) => s.id === id)?.label ?? id;
export const stageIndex = (id) => STAGE_IDS.indexOf(id);
export const ACTIVE_STAGES = STAGE_IDS.slice(0, 6);
/** Stages whose entry changes someone's outcome. A named person must confirm and give a reason. */
export const CONSEQUENTIAL = new Set(['offer', 'hired', 'closed']);

export const CLOSE_REASONS = [
  'Candidate withdrew',
  'Required qualification confirmed missing after human review',
  'Position filled',
  'Position cancelled',
  'No reply from candidate after two contacts',
  'Salary or location expectations could not be met',
];

/**
 * Pure rule check for a stage move. It never performs the move.
 * ctx: { actor:{type:'human'|'ai', permissions:Set|array}, settings, feedbackCount, signoffs, jobStatus }
 */
export function evaluateMove(app, to, ctx) {
  const blockers = [];
  const warnings = [];
  const from = app.stage;
  const perms = new Set(ctx.actor?.permissions ?? []);
  const consequential = CONSEQUENTIAL.has(to);
  const reopening = from === 'closed' || from === 'hired';
  const s = ctx.settings;

  if (!STAGE_IDS.includes(to)) blockers.push('Unknown stage.');
  if (from === to) blockers.push('The candidate is already in this stage.');
  if (ctx.actor?.type !== 'human') blockers.push('Only a person can move a candidate. Automated moves are blocked.');
  if (!perms.has('move')) blockers.push('The current role cannot move candidates.');
  if ((consequential || reopening) && !perms.has('decide')) blockers.push('The current role cannot record offer, hire or close decisions.');

  const jump = stageIndex(to) - stageIndex(from);
  const skipped = to !== 'closed' && !reopening && jump > 1;
  if (skipped && !s.allowStageSkips) blockers.push(`This skips ${jump - 1} stage${jump > 2 ? 's' : ''}. Stage skipping is turned off in Settings.`);
  else if (skipped) warnings.push(`This skips ${jump - 1} stage${jump > 2 ? 's' : ''}. Say why in the reason.`);

  if (to === 'offer' && !reopening) {
    if (s.feedbackBeforeOffer && (ctx.feedbackCount ?? 0) < 1) blockers.push('An offer needs at least one submitted interview scorecard.');
    const have = (ctx.signoffs ?? app.signoffs ?? []).length;
    if (have < s.offerSignoffs) blockers.push(`An offer needs ${s.offerSignoffs} named sign-off${s.offerSignoffs > 1 ? 's' : ''}. ${have} recorded.`);
  }
  if (to === 'hired' && from !== 'offer') blockers.push('Only a candidate with an offer can be marked as hired.');
  if (ctx.jobStatus && ctx.jobStatus !== 'open' && to !== 'closed' && jump > 0) blockers.push('This requisition is not open, so candidates cannot move forward.');

  return {
    allowed: blockers.length === 0,
    blockers,
    warnings,
    requiresConfirmation: consequential || reopening || skipped || s.confirmEveryMove,
    requiresReason: consequential || reopening || skipped,
  };
}

/** Apply a move that has been checked. Throws when a rule or the human confirmation is missing. */
export function applyMove(app, to, ctx, { confirmed = false, reason = '', at }) {
  const check = evaluateMove(app, to, ctx);
  if (!check.allowed) throw new Error(check.blockers[0]);
  if (check.requiresConfirmation && !confirmed) throw new Error('This move needs a person to confirm it.');
  if (check.requiresReason && !reason.trim()) throw new Error('This move needs a written reason.');
  return {
    ...app,
    stage: to,
    stageSince: at,
    closeReason: to === 'closed' ? reason : null,
    history: [...app.history, { stage: to, at, by: ctx.actor.name, reason: reason || null }],
  };
}

const median = (xs) => { if (!xs.length) return 0; const a = [...xs].sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };

/** A stage is a bottleneck when at least three people wait there and the median wait exceeds its target. */
export function detectBottlenecks(apps, slaDays, at) {
  return ACTIVE_STAGES.map((stage) => {
    const waits = apps.filter((a) => a.stage === stage).map((a) => daysBetween(a.stageSince, at));
    const med = median(waits);
    const target = slaDays[stage];
    return { stage, count: waits.length, median: med, target, overdue: waits.filter((w) => w > target).length, bottleneck: waits.length >= 3 && med > target };
  });
}
