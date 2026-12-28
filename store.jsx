import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createSeed, createLedger } from '../data/seed.js';
import { TEMPLATES } from '../data/org.js';
import { load, save, clear } from '../services/storage.js';
import { applyMove, evaluateMove, stageLabel } from '../logic/pipeline.js';
import { evidenceIndex, matchCandidate, STATUS } from '../logic/matching.js';
import { totalYears } from '../ai/cvParser.js';
import { viewCandidate } from '../logic/masking.js';
import { toLedgerRow } from '../logic/analytics.js';
import { skillLabel } from '../data/skills.js';
import { now, DAY, fmtStamp } from '../logic/time.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);
export const LEDGER = createLedger();

const skillsCache = new WeakMap();
export function candidateSkills(c) {
  if (!skillsCache.has(c.parsed)) skillsCache.set(c.parsed, Object.keys(evidenceIndex(c.parsed)));
  return skillsCache.get(c.parsed);
}
const uid = (p) => `${p}-${now().toString(36)}${Math.floor(performance.now() % 1000)}`;

export function StoreProvider({ children, initialRoute, space }) {
  const [state, setState] = useState(() => load(space) ?? createSeed());
  const [route, setRoute] = useState(initialRoute ?? { screen: 'overview' });
  const [toasts, setToasts] = useState([]);
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => { const t = setTimeout(() => save(state, space), 350); return () => clearTimeout(t); }, [state]);

  const toast = useCallback((text, tone = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4600);
  }, []);
  const go = useCallback((screen, params = {}) => { setRoute({ screen, ...params, key: Math.random() }); }, []);

  const actions = useMemo(() => {
    const role = () => ref.current.settings.roles.find((r) => r.id === ref.current.role);
    const can = (p) => role().permissions.includes(p);
    const actor = () => ({ type: 'human', name: ref.current.role === 'admin' ? 'Ragni Chawala' : `Ragni Chawala (as ${role().name})`, permissions: role().permissions });
    const guard = (p) => { if (can(p)) return true; toast(`The role “${role().name}” cannot do this. Change the role in the profile menu.`, 'warn'); return false; };
    const entry = (action, target, detail, kind) => ({ id: uid('L'), at: now(), actor: actor().name, action, target, detail, kind });
    /** Change state and write the audit entry in one step, so that no action goes unrecorded. */
    const commit = (fn, audit, notice) => {
      const s = ref.current;
      const next = { ...s, ...fn(s) };
      if (audit) next.audit = [entry(...audit), ...next.audit];
      if (notice && next.settings.notifications[notice.kind]) next.notifications = [{ id: uid('x'), at: now(), read: false, ...notice }, ...next.notifications].slice(0, 40);
      ref.current = next; setState(next);
    };
    const patch = (list, id, fn) => list.map((x) => (x.id === id ? { ...x, ...fn(x) } : x));
    const name = (id) => ref.current.candidates.find((c) => c.id === id)?.name ?? 'Deleted person';
    const moveCtx = (app) => { const s = ref.current; return { actor: actor(), settings: s.settings, feedbackCount: s.scorecards.filter((x) => x.appId === app.id).length, signoffs: app.signoffs, jobStatus: s.jobs.find((j) => j.id === app.jobId)?.status }; };

    return {
      can, guard, toast,
      check: (app, to) => evaluateMove(app, to, moveCtx(app)),
      move(appId, to, { confirmed, reason }) {
        const app = ref.current.applications.find((a) => a.id === appId);
        try {
          const next = applyMove(app, to, moveCtx(app), { confirmed, reason, at: now() });
          const NEXT = { recruiter: 'Hold a first conversation', manager: 'Collect the manager’s view', interview: 'Plan interviews', assessment: 'Discuss the work sample', offer: 'Agree start date and contract', hired: 'Prepare onboarding', closed: 'Send a personal reply', received: 'Read the application' };
          next.nextAction = NEXT[to];
          commit((s) => {
            const wasHired = app.stage === 'hired', isHired = to === 'hired';
            return { applications: patch(s.applications, appId, () => next), jobs: wasHired === isHired ? s.jobs : patch(s.jobs, app.jobId, (j) => ({ hired: Math.max(0, j.hired + (isHired ? 1 : -1)) })) };
          }, ['Moved a candidate', appId, `${stageLabel(app.stage)} to ${stageLabel(to)}${reason ? `. Reason: ${reason}` : ''}`, 'decision'], { kind: 'stageChanges', text: `${name(app.candidateId)} moved to ${stageLabel(to)}`, to: { screen: 'pipeline', id: appId } });
          toast(`Moved to ${stageLabel(to)}`);
          return true;
        } catch (e) { toast(e.message, 'warn'); return false; }
      },
      signoff(appId, userId) { if (!guard('decide')) return; const u = ref.current.users.find((x) => x.id === userId); commit((s) => ({ applications: patch(s.applications, appId, (a) => ({ signoffs: a.signoffs.includes(userId) ? a.signoffs : [...a.signoffs, userId] })) }), ['Recorded a sign-off', appId, `${u.name} (entered by the demo user)`, 'decision']); },
      bulk(ids, change, label) { if (!guard('move')) return; commit((s) => ({ applications: s.applications.map((a) => (ids.includes(a.id) ? { ...a, ...change } : a)) }), ['Bulk administrative change', `${ids.length} applications`, label, 'job']); toast(`${label} for ${ids.length} application${ids.length > 1 ? 's' : ''}`); },
      setNextAction(id, text) { commit((s) => ({ applications: patch(s.applications, id, () => ({ nextAction: text })) }), ['Changed the next action', id, text, 'job']); },

      saveJob(job) {
        if (!guard('editJobs')) return null;
        const isNew = !job.id;
        const id = job.id ?? `REQ-${Math.max(...ref.current.jobs.map((j) => +j.id.slice(4))) + 1}`;
        const full = { hired: 0, currency: 'EUR', language: 'en', status: 'draft', approval: { status: 'none' }, openedAt: now(), ...job, id, updatedAt: now() };
        commit((s) => ({ jobs: isNew ? [full, ...s.jobs] : s.jobs.map((j) => (j.id === id ? full : j)) }), [isNew ? 'Created a requisition' : 'Edited a requisition', id, full.title, 'job']);
        toast(isNew ? 'Requisition saved as draft' : 'Requisition saved');
        return id;
      },
      jobStatus(id, status) { if (!guard('editJobs')) return; commit((s) => ({ jobs: patch(s.jobs, id, () => ({ status, updatedAt: now() })) }), ['Changed requisition status', id, `Now ${status}`, 'job']); toast(`Requisition is now ${status}`); },
      submitJob(id) { if (!guard('editJobs')) return; commit((s) => ({ jobs: patch(s.jobs, id, () => ({ approval: { status: 'pending', submittedAt: now(), by: null, at: null } })) }), ['Submitted a requisition', id, 'Waiting for approval', 'job'], { kind: 'approvals', text: `${id} is waiting for approval`, to: { screen: 'jobs', id } }); toast('Sent for approval'); },
      decideJob(id, ok, note) { if (!guard('approveJobs')) return; commit((s) => ({ jobs: patch(s.jobs, id, () => ({ status: ok ? 'open' : 'draft', openedAt: now(), approval: { status: ok ? 'approved' : 'returned', by: 'u0', at: now(), note } })) }), [ok ? 'Approved a requisition' : 'Returned a requisition', id, note || 'No note', 'job'], { kind: 'approvals', text: `${id} was ${ok ? 'approved' : 'returned'}`, to: { screen: 'jobs', id } }); toast(ok ? 'Approved and opened' : 'Returned to draft'); },

      addNote(cid, text) { if (!guard('notes')) return; commit((s) => ({ candidates: patch(s.candidates, cid, (c) => ({ notes: [{ id: uid('n'), at: now(), by: actor().name, text }, ...c.notes] })) }), ['Added a note', cid, 'Recruiter note', 'job']); },
      deleteNote(cid, nid) { if (!guard('notes')) return; commit((s) => ({ candidates: patch(s.candidates, cid, (c) => ({ notes: c.notes.filter((n) => n.id !== nid) })) }), ['Deleted a note', cid, 'Recruiter note', 'job']); },
      message(cid, subject, body) { if (!guard('notes')) return; commit((s) => ({ candidates: patch(s.candidates, cid, (c) => ({ messages: [...c.messages, { id: uid('m'), at: now(), dir: 'out', by: actor().name, subject, body }] })) }), ['Recorded a message', cid, `${subject} (simulated, not sent)`, 'job']); toast('Message recorded. Nothing was sent.'); },
      reviewDoc(cid, did) { commit((s) => ({ candidates: patch(s.candidates, cid, (c) => ({ documents: c.documents.map((d) => (d.id === did ? { ...d, status: d.status === 'reviewed' ? 'new' : 'reviewed', by: actor().name } : d)) })) }), ['Changed a document status', cid, did, 'job']); },
      saveExtraction(cid, parsed, detail) { if (!guard('correctAi')) return; commit((s) => ({ candidates: patch(s.candidates, cid, () => ({ parsed })) }), ['Corrected extracted CV data', cid, detail, 'ai']); },

      correct(cid, jobId, skill, value) {
        if (!guard('correctAi')) return;
        const key = `${cid}|${jobId}`;
        commit((s) => { const cur = { ...(s.corrections[key] ?? {}) }; if (value) cur[skill] = { ...value, by: actor().name, at: now() }; else delete cur[skill]; return { corrections: { ...s.corrections, [key]: cur } }; },
          [value ? (value.kind === 'confirm' ? 'Confirmed an AI suggestion' : 'Corrected an AI suggestion') : 'Removed a correction', `${cid} / ${jobId}`, `${skillLabel(skill)}${value ? `: ${STATUS[value.status].label}. ${value.note || 'No note'}` : ''}`, 'ai']);
        toast(value ? 'Your judgement is recorded and used from now on' : 'Correction removed');
      },
      review(key, outcome, note) { if (!guard('correctAi')) return; commit((s) => ({ reviews: { ...s.reviews, [key]: { outcome, note, by: actor().name, at: now() } } }), ['Reviewed an AI recommendation', key, `${outcome}. ${note || ''}`, 'ai']); toast('Review recorded'); },

      saveInterview(x) {
        if (!guard('schedule')) return;
        const isNew = !x.id; const id = x.id ?? uid('I');
        commit((s) => ({ interviews: isNew ? [...s.interviews, { ...x, id, status: 'scheduled' }] : patch(s.interviews, id, () => x) }), [isNew ? 'Scheduled an interview' : 'Rescheduled an interview', id, `${x.candidateId}, ${fmtStamp(x.start)}${x.overrides?.length ? `. Accepted warnings: ${x.overrides.join(' ')}` : ''}`, 'job'], { kind: 'interviews', text: `Interview with ${name(x.candidateId)} on ${fmtStamp(x.start)}`, to: { screen: 'interviews', id } });
        toast(isNew ? 'Interview scheduled. Invitations are simulated.' : 'Interview changed');
        return id;
      },
      cancelInterview(id, reason) { if (!guard('schedule')) return; commit((s) => ({ interviews: patch(s.interviews, id, () => ({ status: 'cancelled', cancelReason: reason })) }), ['Cancelled an interview', id, reason, 'job'], { kind: 'interviews', text: `Interview ${id} was cancelled`, to: { screen: 'interviews' } }); toast('Interview cancelled'); },
      reminders(id, reminders) { commit((s) => ({ interviews: patch(s.interviews, id, () => ({ reminders })) }), ['Changed interview reminders', id, `Candidate ${reminders.candidate ? 'on' : 'off'}, panel ${reminders.panel ? 'on' : 'off'}`, 'job']); },
      scorecard(card) { if (!guard('feedback')) return; commit((s) => ({ scorecards: [...s.scorecards.filter((x) => x.interviewId !== card.interviewId), { ...card, id: uid('S'), by: 'u0', at: now() }] }), ['Submitted a scorecard', card.interviewId, 'Ratings with written evidence', 'decision'], { kind: 'interviews', text: 'A new scorecard was submitted', to: { screen: 'interviews', id: card.interviewId } }); toast('Scorecard submitted'); },
      saveTemplate(t) { if (!guard('settings')) return; commit((s) => { const list = s.templates ?? TEMPLATES; return { templates: t.id ? patch(list, t.id, () => t) : [...list, { ...t, id: uid('t') }] }; }, ['Saved an interview template', t.name, `${t.competencies.length} competencies`, 'settings']); toast('Template saved'); },

      collection(id, cid) { commit((s) => ({ collections: patch(s.collections, id, (c) => ({ members: c.members.includes(cid) ? c.members.filter((m) => m !== cid) : [...c.members, cid] })) }), ['Changed a talent collection', id, cid, 'job']); },
      newCollection(nm, members = []) { commit((s) => ({ collections: [...s.collections, { id: uid('col'), name: nm, members }] }), ['Created a talent collection', nm, `${members.length} people`, 'job']); toast('Collection created'); },
      deleteCollection(id) { commit((s) => ({ collections: s.collections.filter((c) => c.id !== id) }), ['Deleted a talent collection', id, 'People stay in the pool', 'job']); },
      remind(candidateId, days, text) { commit((s) => ({ reminders: [...s.reminders, { id: uid('r'), candidateId, due: now() + days * DAY, text, done: false }] }), ['Added a follow-up reminder', candidateId, `In ${days} days`, 'job']); toast('Reminder added'); },
      doneReminder(id) { commit((s) => ({ reminders: patch(s.reminders, id, (r) => ({ done: !r.done })) })); },
      invite(cid, jobId) {
        if (!guard('move')) return;
        const s0 = ref.current; const job = s0.jobs.find((j) => j.id === jobId); const c = s0.candidates.find((x) => x.id === cid);
        if (s0.applications.some((a) => a.candidateId === cid && a.jobId === jobId)) { toast('This person is already in that process', 'warn'); return; }
        const id = `A-${Math.max(...s0.applications.map((a) => +a.id.slice(2) || 0)) + 1}`; const at = now();
        commit((s) => ({ applications: [...s.applications, { id, candidateId: cid, jobId, stage: 'received', stageSince: at, appliedAt: at, source: 'Talent pool', recruiterId: job.recruiterId, nextAction: 'Ask whether the person is interested', signoffs: [], closeReason: null, history: [{ stage: 'received', at, by: actor().name, reason: 'Added from the talent pool' }] }] }), ['Added a person to a process', id, `${cid} to ${jobId}`, 'decision'], { kind: 'stageChanges', text: `${c.name} was added to ${job.title}`, to: { screen: 'pipeline', id } });
        toast('Added to the pipeline');
      },

      consent(cid, months) { if (!guard('privacy')) return; commit((s) => ({ candidates: patch(s.candidates, cid, (c) => ({ consent: months ? { ...c.consent, status: 'active', until: Math.max(now(), c.consent.until) + months * 30 * DAY } : { ...c.consent, status: 'withdrawn', until: now() } })) }), [months ? 'Renewed consent' : 'Recorded withdrawn consent', cid, months ? `${months} months` : 'Hidden from talent search', 'privacy']); toast(months ? 'Consent renewed (demo record)' : 'Consent withdrawn. The person no longer appears in talent search.'); },
      requestDeletion(cid) { commit((s) => ({ privacyRequests: [...s.privacyRequests, { id: `P-${70 + s.privacyRequests.length + 1}`, candidateId: cid, type: 'Deletion', received: now(), status: 'open' }] }), ['Opened a deletion request', cid, 'Due within one month', 'privacy'], { kind: 'privacy', text: `A deletion request was opened for ${cid}`, to: { screen: 'governance', focus: 'privacy' } }); toast('Deletion request opened'); },
      resolvePrivacy(id) {
        if (!guard('privacy')) return;
        const req = ref.current.privacyRequests.find((r) => r.id === id); const cid = req.candidateId;
        commit((s) => {
          const requests = s.privacyRequests.map((r) => (r.id === id ? { ...r, status: 'done', closed: now() } : r));
          if (req.type !== 'Deletion') return { privacyRequests: requests };
          const apps = s.applications.filter((a) => a.candidateId === cid).map((a) => a.id);
          return { privacyRequests: requests, candidates: s.candidates.filter((c) => c.id !== cid), applications: s.applications.filter((a) => a.candidateId !== cid), interviews: s.interviews.filter((i) => i.candidateId !== cid), scorecards: s.scorecards.filter((x) => !apps.includes(x.appId)), collections: s.collections.map((c) => ({ ...c, members: c.members.filter((m) => m !== cid) })), reminders: s.reminders.filter((r) => r.candidateId !== cid), notifications: s.notifications.filter((n) => !apps.includes(n.to?.id)), corrections: Object.fromEntries(Object.entries(s.corrections).filter(([k]) => !k.startsWith(`${cid}|`))), reviews: Object.fromEntries(Object.entries(s.reviews).filter(([k]) => !k.startsWith(`${cid}|`))) };
        }, [req.type === 'Deletion' ? 'Deleted personal data' : 'Provided a data export', cid, req.type === 'Deletion' ? 'Profile, CV, notes, messages, interviews and matches removed. Only this entry with the ID remains.' : 'Export prepared for the person', 'privacy']);
        toast(req.type === 'Deletion' ? 'All records of this person were deleted' : 'Access request completed');
      },

      settings(change, label) { if (!guard('settings')) return; commit((s) => ({ settings: { ...s.settings, ...change } }), ['Changed a setting', label, JSON.stringify(Object.values(change)[0]).slice(0, 90), 'settings']); },
      upsert(list, item, label) { if (!guard('settings')) return; commit((s) => ({ [list]: s[list].some((x) => x.id === item.id) ? s[list].map((x) => (x.id === item.id ? item : x)) : [...s[list], item] }), [label, item.name ?? item.city, list, 'settings']); toast('Saved'); },
      readAll() { commit((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })); },
      read(id) { commit((s) => ({ notifications: patch(s.notifications, id, () => ({ read: true })) })); },
      setRole(id) { commit(() => ({ role: id }), ['Switched the preview role', id, 'Demo profile', 'settings']); toast(`Previewing as ${ref.current.settings.roles.find((r) => r.id === id).name}`); },
      exported(what) { commit(() => ({}), ['Exported data', what, ref.current.settings.minimisation.stripExports ? 'Names and contact details left out' : 'Full export', 'privacy']); },
      reset() { clear(space); const s = createSeed(); ref.current = s; setState(s); toast('Demo data is back to its starting point'); },
    };
  }, [toast, space]);

  const derived = useMemo(() => {
    const s = state;
    const jobById = Object.fromEntries(s.jobs.map((j) => [j.id, j]));
    const userById = Object.fromEntries(s.users.map((u) => [u.id, u]));
    const deptById = Object.fromEntries(s.departments.map((d) => [d.id, d]));
    const officeById = Object.fromEntries(s.offices.map((o) => [o.id, o]));
    const people = s.candidates.map((c) => {
      const v = viewCandidate(c, s.settings.masking); const app = s.applications.find((a) => a.candidateId === c.id); const skills = candidateSkills(c);
      return { ...v, skills, skillLabels: skills.map(skillLabel), years: totalYears(c.parsed), stage: app?.stage, searchName: s.settings.masking.hideNames ? v.displayName : c.name, app };
    });
    const personById = Object.fromEntries(people.map((p) => [p.id, p]));
    const match = (cid, jobId) => matchCandidate(personById[cid].parsed, jobById[jobId], s.corrections[`${cid}|${jobId}`]);
    return { jobById, userById, deptById, officeById, people, personById, match, templates: s.templates ?? TEMPLATES, rows: [...LEDGER, ...s.applications.filter((a) => jobById[a.jobId]).map((a) => toLedgerRow(a, jobById[a.jobId]))] };
  }, [state]);

  const value = { state, ...derived, act: actions, route, go, toasts };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
