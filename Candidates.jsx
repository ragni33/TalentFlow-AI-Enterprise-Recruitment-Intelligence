import React, { useMemo, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { Avatar, Btn, Dialog, Empty, Failure, Field, Icon, Loading, Select, Sim, Tabs, useCall } from '../components/ui.jsx';
import CvView from '../components/CvView.jsx';
import { SkillPicker } from './Jobs.jsx';
import { filterCandidates, sortBy } from '../logic/search.js';
import { STAGES, stageLabel } from '../logic/pipeline.js';
import { skillLabel } from '../data/skills.js';
import { yearsOf } from '../ai/cvParser.js';
import { api } from '../services/api.js';
import { fmtDate, fmtStamp } from '../logic/time.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const Src = ({ line, on }) => (line ? <button type="button" className="tag line small" onMouseEnter={() => on([line])} onFocus={() => on([line])} onClick={() => on([line])}>Line {line}</button> : <span className="tag gold small">Added by a reviewer</span>);

function EditField({ value, name, line, save, setLines }) {
  const { act } = useStore(); const [v, setV] = useState(null);
  if (v === null) return <div className="row nowrap top" style={{ gap: 8 }}><span className="grow">{value}</span><Src line={line} on={setLines} /><button type="button" className="tf-icon" style={{ width: 30, height: 30 }} aria-label={`Edit ${name}`} onClick={() => act.guard('correctAi') && setV(value)}><Icon n="edit" size={16} /></button></div>;
  return <div className="stack" style={{ gap: 6 }}><textarea className="inp" autoFocus aria-label={name} style={{ minHeight: 60 }} value={v} onChange={(e) => setV(e.target.value)} /><span className="row"><Btn kind="s pri" disabled={!v.trim()} onClick={() => { save(v.trim()); setV(null); }}>Save</Btn><Btn kind="s" onClick={() => setV(null)}>Cancel</Btn></span></div>;
}

function Extraction({ p }) {
  const { act } = useStore(); const [lines, setLines] = useState([]); const [adding, setAdding] = useState(false); const [run, setRun] = useState(false); const call = useCall(); const x = p.parsed;
  const change = (fn, detail) => { const n = structuredClone(x); fn(n); act.saveExtraction(p.id, n, detail); };
  const Edit = ({ id, ...q }) => <EditField key={id} {...q} setLines={setLines} />;
  const again = () => call.run(() => api.extractCv(p.cvText), (r) => { act.saveExtraction(p.id, r, 'Extraction repeated from the original CV'); setRun(true); });
  return (
    <div className="stack l">
      <div className="row between"><p className="muted" style={{ maxWidth: '62ch' }}>A rule-based reader split this synthetic CV into fields. Check them against the source and correct what is wrong.</p><Sim>Simulated CV extraction</Sim></div>
      {x.warnings.map((w, i) => <p key={i} className="note gold">{w.line && <b>Line {w.line}: </b>}{w.message}</p>)}{x.skipped.length > 0 && <p className="note green">Lines {x.skipped.map((s) => s.line).join(' and ')} were skipped on purpose. They hold personal details that do not matter for the job.</p>}
      <div className="cols even" style={{ gap: 28 }}><CvView person={p} lines={lines} scroll={720} />
        <div className="stack l">
          {call.busy && <Loading>Reading the CV again</Loading>}{call.error && <Failure error={call.error} retry={call.retry} />}
          {!call.busy && <>
            {x.summary && <div className="stack s"><h3>Summary</h3>{Edit({ id: 'sum', name: 'summary', value: x.summary.value, line: x.summary.line, save: (v) => change((n) => { n.summary.value = v; n.summary.edited = true; }, 'Summary') })}</div>}
            <div className="stack"><h3>Experience</h3>{x.experience.map((e, i) => <div key={i} className="stack s">{Edit({ id: `e${i}`, name: 'job title', value: e.title, line: e.line, save: (v) => change((n) => { n.experience[i].title = v; }, `Job title, line ${e.line}`) })}<span className="muted small">{e.company}{e.period ? `, ${e.period} (${yearsOf(e)} years)` : ', dates missing'}</span></div>)}</div>
            <div className="stack"><h3>Skills found</h3><div className="row" style={{ gap: 6 }}>{x.skills.map((s, i) => <span key={s.id} className="tag green" onMouseEnter={() => s.line && setLines([s.line])}>{skillLabel(s.id)}{s.line === null && ' (added)'}<button aria-label={`Remove ${skillLabel(s.id)}`} onClick={() => change((n) => n.skills.splice(i, 1), `Removed ${skillLabel(s.id)}`)}><Icon n="x" size={13} /></button></span>)}<button className="tag line" onClick={() => setAdding(!adding)}>Add a skill<Icon n="plus" size={13} /></button></div>{adding && <SkillPicker label="Add a skill" value={[]} exclude={x.skills.map((s) => s.id)} onChange={(v) => { change((n) => n.skills.push({ id: v[0], term: skillLabel(v[0]), line: null }), `Added ${skillLabel(v[0])}`); setAdding(false); }} />}</div>
            <div className="stack"><h3>Education</h3>{x.education.map((e, i) => <div key={i}>{Edit({ id: `d${i}`, name: 'degree', value: `${e.degree}`, line: e.line, save: (v) => change((n) => { n.education[i].degree = v; }, 'Degree') })}<span className="muted small">{e.school}, {e.period}</span></div>)}</div>
            {x.certifications.length > 0 && <div className="stack"><h3>Certifications</h3>{x.certifications.map((e, i) => <div key={i}>{Edit({ id: `c${i}`, name: 'certification', value: e.value, line: e.line, save: (v) => change((n) => { n.certifications[i].value = v; }, 'Certification') })}</div>)}</div>}
            <div className="stack"><h3>Languages</h3>{x.languages.map((e, i) => <div key={i}>{Edit({ id: `l${i}`, name: 'languages', value: e.value, line: e.line, save: (v) => change((n) => { n.languages[i].value = v; }, 'Languages') })}</div>)}</div>
            <div className="row"><Btn kind="s" onClick={again}>Read the CV again</Btn>{run && <span className="muted small">Fields were reset to the original reading.</span>}</div></>}
        </div></div>
    </div>
  );
}

function Compose({ p, onClose }) {
  const { act, jobById } = useStore(); const job = p.app && jobById[p.app.jobId]?.title; const de = p.lang === 'de';
  const T = { reply: de ? ['Rückmeldung zu Ihrer Bewerbung', `Guten Tag,\n\nvielen Dank für Ihre Geduld. Wir lesen Ihre Unterlagen${job ? ` für ${job}` : ''} gerade im Team und melden uns bis Ende der Woche mit dem nächsten Schritt.\n\nFreundliche Grüße\nMarenthal Recruiting`] : ['An update on your application', `Hello,\n\nthank you for your patience. The team is reading your application${job ? ` for ${job}` : ''} now, and you will hear about the next step by the end of this week.\n\nKind regards\nMarenthal recruiting`], ask: de ? ['Eine Rückfrage zu Ihrem Lebenslauf', 'Guten Tag,\n\nzu einem Punkt in Ihrem Lebenslauf würden wir gern mehr erfahren. Können Sie uns ein Beispiel nennen?\n\nFreundliche Grüße\nMarenthal Recruiting'] : ['A question about your CV', 'Hello,\n\nwe would like to understand one point in your CV better. Could you share an example from your work?\n\nKind regards\nMarenthal recruiting'] };
  const [m, setM] = useState(T.reply);
  return <Dialog title="Write a message" onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="pri" disabled={!m[0].trim() || !m[1].trim()} onClick={() => { act.message(p.id, ...m); onClose(); }}>Record message</Btn></>}><div className="stack"><p className="note">This demo does not send email. The message is saved in the history.</p><div className="row"><button className="tag line" onClick={() => setM(T.reply)}>Status update</button><button className="tag line" onClick={() => setM(T.ask)}>Ask about the CV</button></div><Field label="Subject"><input className="inp" value={m[0]} onChange={(e) => setM([e.target.value, m[1]])} /></Field><Field label="Message"><textarea className="inp" rows={9} value={m[1]} onChange={(e) => setM([m[0], e.target.value])} /></Field></div></Dialog>;
}

export function Notes({ p }) {
  const { act } = useStore(); const [t, setT] = useState('');
  return <div className="stack"><Field label="Add a note" hint="Write about job-related facts only. The person can ask to read this."><textarea className="inp" value={t} onChange={(e) => setT(e.target.value)} /></Field><span><Btn kind="s pri" disabled={!t.trim()} onClick={() => { act.addNote(p.id, t.trim()); setT(''); }}>Save note</Btn></span>
    {p.notes.length ? <ul className="list">{p.notes.map((n) => <li key={n.id} style={{ padding: '11px 0' }}><p>{n.text}</p><p className="row between"><span className="muted small">{n.by}, {fmtStamp(n.at)}</span><button className="link small" onClick={() => act.deleteNote(p.id, n.id)}>Delete</button></p></li>)}</ul> : <p className="muted">No notes yet.</p>}</div>;
}

function Profile({ p, tab0 }) {
  const { state, act, go, jobById, userById, deptById } = useStore(); const [tab, setTab] = useState(tab0 ?? 'profile'); const [write, setWrite] = useState(false); const x = p.parsed; const apps = state.applications.filter((a) => a.candidateId === p.id);
  const doc = p.documents;
  return (
    <div className="body-in stack l">
      <div className="row between top"><div className="row nowrap top" style={{ gap: 16 }}><Avatar p={p} size="lg" /><div><h1>{p.displayName}</h1><p className="muted" style={{ marginTop: 3 }}>{p.headline}, {p.city}</p></div></div><div className="row"><Btn onClick={() => act.guard('notes') && setWrite(true)}>Write message</Btn>{p.app && <Btn kind="pri" onClick={() => go('matching', { job: p.app.jobId, id: p.id })}>Compare with role</Btn>}</div></div>
      <Tabs value={tab} onChange={setTab} options={[['profile', 'Profile'], ['cv', 'CV and extraction'], ['history', 'Applications'], ['contact', 'Notes and messages'], ['docs', `Documents (${doc.filter((d) => d.status === 'new').length} to review)`]]} />
      {tab === 'profile' && <div className="cols"><div className="stack l"><p className="serif" style={{ fontSize: 20, lineHeight: 1.45 }}>{x.summary?.value}</p><section className="stack"><h2>Experience</h2><ul className="time">{x.experience.map((e, i) => <li key={i}><span className="d">{e.period || 'No dates'}</span><span className="e"><b>{e.title}</b><br /><span className="muted">{e.company}</span><ul style={{ marginTop: 6 }}>{e.points.map((q, k) => <li key={k} style={{ paddingLeft: 14, textIndent: -14 }} className="small">– {q.value}</li>)}</ul></span></li>)}</ul></section><section className="stack"><h2>Education</h2>{x.education.map((e, i) => <p key={i}><b>{e.degree}</b><br /><span className="muted">{state.settings.masking.hideNames ? 'School hidden' : e.school}, {e.period}</span></p>)}</section></div>
        <div className="stack l"><section className="stack"><h3>Skills</h3><div className="row" style={{ gap: 6 }}>{p.skills.map((s) => <span key={s} className="tag green">{skillLabel(s)}</span>)}</div></section>{x.certifications.length > 0 && <section className="stack s"><h3>Certifications</h3>{x.certifications.map((c, i) => <p key={i}>{c.value}</p>)}</section>}{(x.projects.length > 0 || p.portfolio) && <section className="stack s"><h3>Projects and portfolio</h3>{x.projects.map((c, i) => <p key={i}>{c.value}</p>)}{p.portfolio && <p className="muted small">{p.portfolio.label}: {state.settings.masking.hideNames ? 'hidden' : p.portfolio.url}</p>}</section>}<section className="stack s"><h3>Languages</h3><p>{x.languages.map((l) => l.value).join(', ')}</p></section>
          <section className="stack s sec"><h3>Contact and availability</h3><p>{p.displayEmail}<br />{p.displayPhone}</p><p>{p.availability.map((a) => `${DAYS[a.day]} ${a.from} to ${a.to}`).join(', ')}<br /><span className="muted small">{p.city} time. Notice period {p.noticeWeeks} weeks.</span></p></section>
          <section className="stack s sec"><h3>Consent</h3><p>{{ active: 'Active', expired: 'Expired', withdrawn: 'Withdrawn' }[p.consent.status]}, until {fmtDate(p.consent.until)}<br /><span className="muted small">For: {p.consent.purposes.join(', ').toLowerCase()}</span></p><button className="link small" style={{ alignSelf: 'flex-start' }} onClick={() => go('governance', { focus: 'privacy', id: p.id })}>Manage consent</button></section></div></div>}
      {tab === 'cv' && <Extraction p={p} />}
      {tab === 'history' && <div className="stack xl">{apps.length ? apps.map((a) => <section key={a.id} className="stack"><div className="row between"><div><h2>{jobById[a.jobId]?.title}</h2><p className="muted">{stageLabel(a.stage)}, via {a.source.toLowerCase()}, recruiter {userById[a.recruiterId]?.name}</p></div><Btn onClick={() => go('pipeline', { id: a.id })}>Open in pipeline</Btn></div><Activity a={a} /></section>) : <Empty title="No current application">{p.type === 'internal' ? `Works at Marenthal in ${deptById[p.department].name}.` : 'This person is in the talent pool.'}</Empty>}{p.past.length > 0 && <section className="stack sec"><h2>Earlier applications</h2>{p.past.map((q, i) => <p key={i}><b>{q.job}</b>, {q.year}<br /><span className="muted">{q.outcome}</span></p>)}</section>}</div>}
      {tab === 'contact' && <div className="cols even"><section className="stack"><h2>Notes</h2><Notes p={p} /></section><section className="stack"><div className="row between"><h2>Messages</h2><Btn kind="s" onClick={() => act.guard('notes') && setWrite(true)}>Write message</Btn></div>{p.messages.length ? <ul className="list">{[...p.messages].reverse().map((m) => <li key={m.id} style={{ padding: '12px 0' }} lang={p.lang}><b>{m.subject}</b><p className="muted small">{m.dir === 'in' ? `From ${p.displayName}` : `Sent by ${m.by}`}, {fmtStamp(m.at)}</p><p className="prose" style={{ marginTop: 5 }}>{m.body}</p></li>)}</ul> : <p className="muted">No messages yet.</p>}</section></div>}
      {tab === 'docs' && <div className="stack"><ul className="list">{doc.map((d) => <li key={d.id} className="row between" style={{ padding: '13px 0' }}><div><b>{d.name}</b><p className="muted small">{d.status === 'reviewed' ? `Reviewed${d.by ? ` by ${d.by}` : ''}` : 'Not reviewed yet'}. {d.id === 'd1' ? 'Text shown under CV and extraction.' : 'Synthetic placeholder without file content.'}</p></div><div className="row">{d.id === 'd1' && <Btn kind="s" onClick={() => setTab('cv')}>Read</Btn>}<Btn kind="s" onClick={() => act.reviewDoc(p.id, d.id)}>{d.status === 'reviewed' ? 'Mark as new' : 'Mark as reviewed'}</Btn></div></li>)}</ul></div>}
      {write && <Compose p={p} onClose={() => setWrite(false)} />}
    </div>
  );
}
export const Activity = ({ a }) => <ul className="time">{[...a.history].reverse().map((h, i) => <li key={i}><span className="d">{fmtDate(h.at)}</span><span className="e"><b>{stageLabel(h.stage)}</b><br /><span className="muted small">{h.by}{h.reason ? `. ${h.reason}` : ''}</span></span></li>)}</ul>;

export default function Candidates({ route }) {
  const { people, state } = useStore(); const all = useMemo(() => people.filter((p) => p.type !== 'internal'), [people]);
  const [f, setF] = useState({ skills: [], skillMode: 'all' }); const [sort, setSort] = useState('searchName:asc'); const [sel, setSel] = useState(route.id ?? all[0]?.id); const [open, setOpen] = useState(!!route.id); const [more, setMore] = useState(false);
  React.useEffect(() => { if (route.id) { setSel(route.id); setOpen(true); } }, [route.key]);
  const list = useMemo(() => { const [k, d] = sort.split(':'); return sortBy(filterCandidates(all, f), k, d); }, [all, f, sort]); const set = (k) => (v) => setF({ ...f, [k]: v }); const p = people.find((c) => c.id === sel);
  return (
    <div className={`split ${open ? 'open' : ''}`}><div className="side"><div className="side-head stack"><h1 style={{ fontSize: 27 }}>Candidates</h1><input className="inp" aria-label="Search candidates" placeholder="Search name, title, city or skill" value={f.q ?? ''} onChange={(e) => set('q')(e.target.value)} />
      <SkillPicker label="Filter by skill" placeholder="Filter by skill" value={f.skills} onChange={set('skills')} />
      {f.skills.length > 1 && <Select label="Skill rule" value={f.skillMode} onChange={set('skillMode')} options={[['all', 'Has every chosen skill'], ['any', 'Has at least one']]} />}
      {more && <><div className="row nowrap" style={{ gap: 8 }}><Select label="Department" value={f.department} onChange={set('department')} all="All departments" options={state.departments.map((d) => [d.id, d.name])} /><Select label="Stage" value={f.stage} onChange={set('stage')} all="All stages" options={STAGES.map((s) => [s.id, s.label])} /></div><div className="row nowrap" style={{ gap: 8 }}><Select label="CV language" value={f.language} onChange={set('language')} all="Any CV language" options={[['en', 'English CV'], ['de', 'German CV']]} /><Select label="Experience" value={f.minYears} onChange={(v) => set('minYears')(+v)} all="Any experience" options={[[3, '3+ years'], [5, '5+ years'], [8, '8+ years']]} /></div><Select label="Sort" value={sort} onChange={setSort} options={[['searchName:asc', 'Sort by name'], ['years:desc', 'Sort by experience'], ['city:asc', 'Sort by city']]} /></>}
      <div className="row between"><span className="muted small" aria-live="polite">{list.length} of {all.length} people</span><button className="link small" onClick={() => setMore(!more)}>{more ? 'Fewer filters' : 'More filters'}</button></div></div>
      {list.length ? list.map((c) => <button key={c.id} className="item" aria-current={c.id === sel} onClick={() => { setSel(c.id); setOpen(true); }}><Avatar p={c} /><span className="grow"><b>{c.displayName}</b><br /><span className="muted small">{c.headline}, {c.city}</span></span><span className="small muted">{c.stage ? STAGES.find((s) => s.id === c.stage).short : 'Pool'}</span></button>) : <Empty title="Nobody matches these filters" action={<Btn onClick={() => setF({ skills: [], skillMode: 'all' })}>Clear filters</Btn>}>Remove a skill or widen the search.</Empty>}</div>
      <div className="body">{p ? <><button className="link only-c" style={{ margin: '14px 16px 0' }} onClick={() => setOpen(false)}>Back to all candidates</button><Profile p={p} key={p.id} tab0={route.tab} /></> : <Empty title="Choose a candidate">Select someone from the list.</Empty>}</div></div>
  );
}
