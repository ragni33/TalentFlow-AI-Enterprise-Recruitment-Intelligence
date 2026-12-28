import React, { useMemo, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { Btn, Confirm, Dialog, Empty, Failure, Field, Icon, Loading, Select, Sim, money, useCall } from '../components/ui.jsx';
import { filterJobs, sortBy } from '../logic/search.js';
import { SKILLS, skillLabel } from '../data/skills.js';
import { checkLanguage, applySuggestion } from '../ai/inclusive.js';
import { api } from '../services/api.js';
import { ACTIVE_STAGES } from '../logic/pipeline.js';
import { daysBetween, fmtDate, now } from '../logic/time.js';

export const REMOTE = { onsite: 'On site', hybrid: 'Hybrid', remote: 'Remote in country' };
const TONE = { open: 'green', draft: '', paused: 'gold', closed: 'line' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const StatusTag = ({ s }) => <span className={`tag ${TONE[s]}`}>{cap(s)}</span>;
const blank = { title: '', department: 'ai', office: 'ber', managerId: 'u5', recruiterId: 'u1', remote: 'hybrid', minYears: 3, target: 1, salary: [60000, 80000], currency: 'EUR', language: 'en', required: [], preferred: [], description: '' };

/** Shows the plain-text description with headings and lists. */
function JobText({ job }) {
  const lines = job.description.split('\n').filter((l, i) => l.trim() && !(i === 0 && l.length < 90 && l.startsWith(job.title.slice(0, 12)))); const out = [];
  lines.forEach((l, i) => { if (l.startsWith('- ')) { if (Array.isArray(out.at(-1))) out.at(-1).push(l.slice(2)); else out.push([l.slice(2)]); } else out.push(l.length < 34 && !/[.!?]$/.test(l) && lines[i + 1] ? { h: l } : l); });
  return <div className="stack" lang={job.language} style={{ maxWidth: '66ch' }}>{out.map((x, i) => (Array.isArray(x) ? <ul key={i} style={{ listStyle: 'disc', paddingLeft: 20 }} className="stack s">{x.map((t) => <li key={t}>{t}</li>)}</ul> : x.h ? <h3 key={i} style={{ marginTop: 10 }}>{x.h}</h3> : <p key={i}>{x}</p>))}</div>;
}

export function SkillPicker({ value, onChange, exclude = [], label, placeholder = 'Type to add a skill' }) {
  const [q, setQ] = useState('');
  const hits = q ? SKILLS.filter((s) => !value.includes(s.id) && !exclude.includes(s.id) && [s.label, s.de, ...s.aliases].some((t) => t.toLowerCase().includes(q.toLowerCase()))).slice(0, 6) : [];
  return <div className="stack" style={{ gap: 7 }}><div className="row" style={{ gap: 6 }}>{value.map((id) => <button type="button" key={id} className="tag green" aria-label={`Remove ${skillLabel(id)}`} onClick={() => onChange(value.filter((x) => x !== id))}>{skillLabel(id)}<Icon n="x" size={13} /></button>)}</div>
    <input className="inp" aria-label={label} placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) { e.preventDefault(); onChange([...value, hits[0].id]); setQ(''); } }} />
    {q && <div className="row" style={{ gap: 6 }}>{hits.length ? hits.map((s) => <button type="button" key={s.id} className="tag line" onClick={() => { onChange([...value, s.id]); setQ(''); }}>{s.label}<Icon n="plus" size={13} /></button>) : <span className="muted small">No skill in the demo catalogue matches “{q}”.</span>}</div>}</div>;
}

function Editor({ job, onClose, onSaved }) {
  const { state, act, deptById, officeById } = useStore();
  const [f, setF] = useState(() => structuredClone(job ?? blank)); const [errors, setErrors] = useState({}); const [tone, setTone] = useState('clear'); const [drafted, setDrafted] = useState(false); const [replace, setReplace] = useState(false);
  const call = useCall();
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }));
  const flags = useMemo(() => checkLanguage(f.description), [f.description]);
  const draft = () => call.run(() => api.draftJob({ ...f, minYears: +f.minYears }, { departmentName: deptById[f.department].name, officeName: officeById[f.office].city, language: f.language, tone }), (t) => { set('description')(t); setDrafted(true); });
  const save = () => {
    const e = {};
    if (!f.title.trim()) e.title = 'Add a job title.';
    if (!f.required.length) e.required = 'Add at least one required skill. Matching depends on it.';
    if (!(+f.salary[0] > 0) || +f.salary[1] < +f.salary[0]) e.salary = 'The upper end must be at least the lower end.';
    if (!(+f.target >= 1)) e.target = 'At least one person.';
    if (f.description.trim().length < 40) e.description = 'Write or draft a description first.';
    setErrors(e); if (Object.keys(e).length) return;
    const id = act.saveJob({ ...f, title: f.title.trim(), minYears: +f.minYears, target: +f.target, salary: f.salary.map(Number), currency: f.office === 'lon' ? 'GBP' : 'EUR' });
    if (id) onSaved(id);
  };
  const Err = ({ k }) => (errors[k] ? <small role="alert" style={{ color: '#8a3a20' }}>{errors[k]}</small> : null);
  return (
    <Dialog wide title={job ? `Edit ${job.id}` : 'New requisition'} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="pri" onClick={save}>{job ? 'Save changes' : 'Save as draft'}</Btn></>}>
      <div className="stack l">
        <Field label="Job title"><input className="inp" value={f.title} onChange={set('title')} /><Err k="title" /></Field>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,180px),1fr))', gap: 14 }}>
          <Field label="Department"><Select value={f.department} onChange={(v) => setF({ ...f, department: v, managerId: deptById[v].lead })} options={state.departments.filter((d) => d.active).map((d) => [d.id, d.name])} /></Field>
          <Field label="Hiring manager"><Select value={f.managerId} onChange={set('managerId')} options={state.users.filter((u) => u.role === 'manager').map((u) => [u.id, u.name])} /></Field>
          <Field label="Recruiter"><Select value={f.recruiterId} onChange={set('recruiterId')} options={state.users.filter((u) => u.role === 'recruiter').map((u) => [u.id, u.name])} /></Field>
          <Field label="Office"><Select value={f.office} onChange={set('office')} options={state.offices.filter((o) => o.active).map((o) => [o.id, o.city])} /></Field>
          <Field label="Working arrangement"><Select value={f.remote} onChange={set('remote')} options={Object.entries(REMOTE)} /></Field>
          <Field label="Experience, in years"><input className="inp" type="number" min="0" max="30" value={f.minYears} onChange={set('minYears')} /></Field>
          <Field label="People to hire"><input className="inp" type="number" min="1" max="50" value={f.target} onChange={set('target')} /><Err k="target" /></Field>
          <div className="fld"><span style={{ fontWeight: 600, fontSize: 13.5 }}>Salary range, {f.office === 'lon' ? 'GBP' : 'EUR'}</span><div className="row nowrap"><input className="inp" type="number" step="1000" aria-label="Lowest salary" value={f.salary[0]} onChange={(e) => setF({ ...f, salary: [e.target.value, f.salary[1]] })} /><input className="inp" type="number" step="1000" aria-label="Highest salary" value={f.salary[1]} onChange={(e) => setF({ ...f, salary: [f.salary[0], e.target.value] })} /></div><Err k="salary" /></div>
        </div>
        <div className="cols even" style={{ gap: 24 }}><div className="fld"><span style={{ fontWeight: 600, fontSize: 13.5 }}>Required skills</span><SkillPicker label="Add a required skill" value={f.required} exclude={f.preferred} onChange={set('required')} /><Err k="required" /></div><div className="fld"><span style={{ fontWeight: 600, fontSize: 13.5 }}>Preferred skills</span><SkillPicker label="Add a preferred skill" value={f.preferred} exclude={f.required} onChange={set('preferred')} /></div></div>
        <div className="sec stack">
          <div className="row between"><h3>Job description</h3><Sim>Simulated drafting, built from templates</Sim></div>
          <div className="row"><Select label="Language" value={f.language} onChange={set('language')} options={[['en', 'English'], ['de', 'German']]} style={{ width: 'auto' }} /><Select label="Tone" value={tone} onChange={setTone} options={[['clear', 'Clear and brief'], ['warm', 'Warm']]} style={{ width: 'auto' }} /><Btn icon="spark" disabled={call.busy || !f.required.length} onClick={() => (f.description.trim() ? setReplace(true) : draft())}>Draft from the fields above</Btn></div>
          {replace && <div className="note gold row between"><span>Replace the current text with a new draft?</span><span className="row"><Btn kind="s" onClick={() => setReplace(false)}>Keep my text</Btn><Btn kind="s pri" onClick={() => { setReplace(false); draft(); }}>Replace</Btn></span></div>}
          {call.busy && <Loading>Preparing a draft</Loading>}{call.error && <Failure error={call.error} retry={call.retry} />}
          {drafted && <p className="small" style={{ color: 'var(--gold-ink)' }}>This is a draft. Read and edit it before you send it for approval.</p>}
          <textarea className="inp" aria-label="Job description" rows={13} value={f.description} onChange={set('description')} /><Err k="description" />
          <h4>Inclusive language</h4>
          {flags.length ? <ul className="list">{flags.map((x) => <li key={x.index} className="row between" style={{ padding: '9px 0' }}><span><b>“{x.term}”</b> could be “{x.suggestion}”<br /><span className="muted small">{x.why}</span></span><Btn kind="s" onClick={() => set('description')(applySuggestion(f.description, x))}>Use this</Btn></li>)}</ul> : <p className="muted small">No flagged wording. The check uses a fixed word list, so read the text yourself too.</p>}
        </div>
      </div>
    </Dialog>
  );
}

function Workflow({ job }) {
  const { act, userById } = useStore(); const [note, setNote] = useState(''); const a = job.approval;
  const steps = [['Written', true, `Last edited ${fmtDate(job.updatedAt)}`], ['Sent for approval', ['pending', 'approved', 'returned'].includes(a.status), a.submittedAt && fmtDate(a.submittedAt)], [a.status === 'returned' ? 'Returned with a note' : 'Approved', ['approved', 'returned'].includes(a.status), a.at && `${userById[a.by]?.name}, ${fmtDate(a.at)}`], ['Published', ['open', 'paused', 'closed'].includes(job.status), a.at && job.status !== 'draft' && fmtDate(job.openedAt)]];
  return <div className="stack"><ol className="row" style={{ gap: 0, alignItems: 'stretch' }}>{steps.map(([l, done, s], i) => <li key={l} style={{ flex: '1 1 150px', borderTop: `4px solid ${done ? 'var(--forest)' : 'var(--line)'}`, padding: '10px 14px 4px 0', marginRight: i < 3 ? 4 : 0 }}><b style={{ fontWeight: 600 }}>{l}</b><br /><span className="muted small">{done ? s || 'Done' : 'Not yet'}</span></li>)}</ol>
    {a.note && <p className="note">{a.note}</p>}
    {job.status === 'draft' && a.status !== 'pending' && <span><Btn kind="pri" onClick={() => act.submitJob(job.id)}>Send for approval</Btn></span>}
    {a.status === 'pending' && <div className="note gold stack"><p><b>Waiting for a decision.</b> A person with the approval permission decides. In this demo you can act as that person.</p><input className="inp" aria-label="Note for the requester" placeholder="Note for the requester (needed to return it)" value={note} onChange={(e) => setNote(e.target.value)} /><span className="row"><Btn kind="pri s" onClick={() => act.decideJob(job.id, true, note)}>Approve and open</Btn><Btn kind="s" disabled={!note.trim()} onClick={() => act.decideJob(job.id, false, note)}>Return with note</Btn></span></div>}</div>;
}

export default function Jobs({ route }) {
  const { state, deptById, officeById, userById, go, act } = useStore();
  const [f, setF] = useState({ status: 'all', department: route.department ?? '' }); const [sort, setSort] = useState('openedAt:desc'); const [sel, setSel] = useState(route.id ?? state.jobs[0]?.id); const [open, setOpen] = useState(!!route.id); const [edit, setEdit] = useState(route.create ? 'new' : null); const [ask, setAsk] = useState(null);
  React.useEffect(() => { if (route.id) { setSel(route.id); setOpen(true); } if (route.create) setEdit('new'); if (route.department) setF({ status: 'open', department: route.department }); }, [route.key]);
  const list = useMemo(() => { const [k, dir] = sort.split(':'); return sortBy(filterJobs(state.jobs.map((j) => ({ ...j, departmentName: deptById[j.department]?.name, managerName: userById[j.managerId]?.name, skillLabels: [...j.required, ...j.preferred].map(skillLabel), people: state.applications.filter((a) => a.jobId === j.id && ACTIVE_STAGES.includes(a.stage)).length })), f), k, dir); }, [state.jobs, state.applications, f, sort]);
  const job = state.jobs.find((j) => j.id === sel); const set = (k) => (v) => setF({ ...f, [k]: v }); const at = now();
  const inJob = state.applications.filter((a) => a.jobId === sel && ACTIVE_STAGES.includes(a.stage)).length;
  return (
    <div className={`split ${open ? 'open' : ''}`}>
      <div className="side"><div className="side-head stack"><div className="row between"><h1 style={{ fontSize: 27 }}>Requisitions</h1><Btn kind="s pri" icon="plus" onClick={() => setEdit('new')}>New</Btn></div>
        <input className="inp" aria-label="Search requisitions" placeholder="Search title, skill or manager" value={f.q ?? ''} onChange={(e) => set('q')(e.target.value)} />
        <div className="row nowrap" style={{ gap: 8 }}><Select label="Status" value={f.status} onChange={set('status')} options={[['all', 'All statuses'], ...['open', 'draft', 'paused', 'closed'].map((s) => [s, cap(s)])]} /><Select label="Office" value={f.office} onChange={set('office')} all="All offices" options={state.offices.map((o) => [o.id, o.city])} /></div>
        <div className="row nowrap" style={{ gap: 8 }}><Select label="Department" value={f.department} onChange={set('department')} all="All departments" options={state.departments.map((d) => [d.id, d.name])} /><Select label="Sort" value={sort} onChange={setSort} options={[['openedAt:desc', 'Newest'], ['openedAt:asc', 'Open longest'], ['title:asc', 'Title'], ['people:desc', 'Most people']]} /></div>
        <span className="muted small" aria-live="polite">{list.length} of {state.jobs.length} requisitions</span></div>
        {list.length ? list.map((j) => <button key={j.id} className="item" aria-current={j.id === sel} onClick={() => { setSel(j.id); setOpen(true); }}><span className="grow"><b>{j.title}</b><br /><span className="muted small">{j.departmentName}, {officeById[j.office]?.city}</span></span><span className="stack s" style={{ alignItems: 'flex-end' }}><StatusTag s={j.status} /><span className="small muted">{j.people} in process</span></span></button>) : <Empty title="No requisitions match" action={<Btn onClick={() => setF({ status: 'all' })}>Clear filters</Btn>}>Try fewer filters.</Empty>}
      </div>
      <div className="body">{job ? <div className="body-in stack xl" key={job.id}>
        <div><button className="link only-c" style={{ marginBottom: 12 }} onClick={() => setOpen(false)}>Back to all requisitions</button><div className="row between top"><div className="grow" style={{ minWidth: 240 }}><h1>{job.title}</h1><div className="row" style={{ marginTop: 8 }}><StatusTag s={job.status} /><span className="muted">{job.id}, {job.hired} of {job.target} hired{job.status === 'open' && `, open for ${daysBetween(job.openedAt, at)} days`}</span></div></div>
          <div className="row"><Btn icon="edit" onClick={() => act.guard('editJobs') && setEdit(job)}>Edit</Btn>{job.status === 'open' && <Btn onClick={() => act.jobStatus(job.id, 'paused')}>Pause</Btn>}{job.status === 'paused' && <Btn onClick={() => act.jobStatus(job.id, 'open')}>Reopen</Btn>}{['open', 'paused'].includes(job.status) && <Btn onClick={() => setAsk(job)}>Close</Btn>}{job.status === 'closed' && <Btn onClick={() => act.jobStatus(job.id, 'open')}>Reopen</Btn>}</div></div></div>
        <dl className="facts">{[['Department', deptById[job.department]?.name], ['Hiring manager', userById[job.managerId]?.name], ['Recruiter', userById[job.recruiterId]?.name], ['Location', `${officeById[job.office]?.city}, ${REMOTE[job.remote].toLowerCase()}`], ['Experience', `At least ${job.minYears} years`], ['Salary range', `${money(job.salary[0], job.currency)} to ${money(job.salary[1], job.currency)}`]].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        <section className="sec"><h2 style={{ marginBottom: 14 }}>Approval</h2><Workflow job={job} key={job.id + job.approval.status} /></section>
        <div className="cols sec" style={{ gap: 44 }}><section className="stack"><h2>Description</h2><JobText job={job} />{checkLanguage(job.description).length > 0 && <div className="note gold row between"><span>{checkLanguage(job.description).length} phrases could put people off.</span><Btn kind="s" onClick={() => setEdit(job)}>Review wording</Btn></div>}</section>
          <section className="stack l"><div className="stack"><h3>Required skills</h3><div className="row" style={{ gap: 6 }}>{job.required.map((s) => <span key={s} className="tag green">{skillLabel(s)}</span>)}</div></div><div className="stack"><h3>Preferred skills</h3><div className="row" style={{ gap: 6 }}>{job.preferred.length ? job.preferred.map((s) => <span key={s} className="tag line">{skillLabel(s)}</span>) : <span className="muted">None</span>}</div></div>
            <div className="stack sec"><h3>{inJob} people in process</h3><span className="row"><Btn kind="s" disabled={!inJob} onClick={() => go('pipeline', { job: job.id })}>Open pipeline</Btn><Btn kind="s" disabled={!inJob} onClick={() => go('matching', { job: job.id })}>Compare evidence</Btn><Btn kind="s" onClick={() => go('talent', { query: job.required })}>Search talent pool</Btn></span></div></section></div>
      </div> : <Empty title="Choose a requisition">Select one from the list.</Empty>}</div>
      {edit && <Editor job={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSaved={(id) => { setEdit(null); setF({ status: 'all' }); setSel(id); setOpen(true); }} />}
      {ask && <Confirm title={`Close ${ask.id}?`} confirm="Close requisition" danger onClose={() => setAsk(null)} onConfirm={() => act.jobStatus(ask.id, 'closed')}><p>{inJob} people are still in process. Closing the requisition does not reject them. Each person needs their own decision in the pipeline.</p></Confirm>}
    </div>
  );
}
