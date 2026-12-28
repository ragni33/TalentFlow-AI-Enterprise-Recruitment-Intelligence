import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { Avatar, Btn, Empty, Field, Glyph, GlyphLegend, Select, Seg, Sim } from '../components/ui.jsx';
import { STATUS, confidenceBand, evidenceIndex } from '../logic/matching.js';
import { extractConcepts, similarity } from '../ai/semantic.js';
import { skillLabel } from '../data/skills.js';
import { stageLabel, ACTIVE_STAGES } from '../logic/pipeline.js';
import { maskText } from '../logic/masking.js';
import { fmtStamp } from '../logic/time.js';

const INK = { evidenced: '#1F4A38', stated: '#6E9A78', transferable: '#C9982F', missing: '#A34A2F' };
export const Cover = ({ rows }) => <div className="cover" role="img" aria-label={Object.keys(STATUS).map((s) => `${rows.filter((r) => r.status === s).length} ${STATUS[s].label.toLowerCase()}`).join(', ')}>{['evidenced', 'stated', 'transferable', 'missing'].flatMap((s) => rows.filter((r) => r.status === s).map((r) => <i key={r.skill} title={`${skillLabel(r.skill)}: ${STATUS[s].label}`} style={s === 'missing' ? { boxShadow: 'inset 0 0 0 1.5px #A34A2F' } : { background: INK[s] }} />))}</div>;

function Detail({ row, p, job, onLines }) {
  const { act, state } = useStore(); const [mode, setMode] = useState(null); const [st, setSt] = useState(row.status); const [note, setNote] = useState('');
  const t = state.settings.thresholds; const band = confidenceBand(row.confidence, t); const c = row.correction; const mask = (x) => (state.settings.masking.hideNames ? maskText(x, { name: p.name }).text : x);
  return (
    <div className="stack l">
      <div><p className="muted">{row.level === 'required' ? 'Required' : 'Preferred'}</p><h2>{skillLabel(row.skill)}</h2></div>
      <div className="row"><Glyph s={row.status} /><b>{STATUS[row.status].label}</b><span className="muted">{c ? `set by ${c.by}` : `${band} confidence (${row.confidence.toFixed(2)})`}</span></div>
      <div className="stack s"><h4>Why this suggestion</h4><p>{row.why}</p>{row.via && <p>{skillLabel(row.via)} is linked to {skillLabel(row.skill)} with a similarity of {row.similarity.toFixed(2)} in the demo skills map.</p>}{c && <p className="note green"><b>{c.by}:</b> {c.note || 'Confirmed without a note.'}<br /><span className="small">{fmtStamp(c.at)}. The simulated AI said {STATUS[row.aiStatus].label.toLowerCase()}.</span></p>}{!c && band === 'Low' && <p className="note gold">Low confidence. Please check with the candidate before you rely on it.</p>}</div>
      <div className="stack s"><h4>Evidence in the CV</h4>{row.evidence.length ? row.evidence.slice(0, 5).map((e, i) => <button key={i} className="ev on" style={{ height: 'auto', padding: '8px 12px', marginBottom: 4, textAlign: 'left' }} onClick={() => onLines(e.line)}><span>{e.line ?? '+'}</span><span>{mask(e.kind === 'listed' ? `Listed as “${e.text}”` : e.text)}<br /><span className="muted">{e.where}{e.years ? `, ${e.years} years` : ''}</span></span></button>) : <p className="muted">No line supports this requirement.</p>}</div>
      {mode ? <div className="note stack"><Field label="Your judgement"><Select value={st} onChange={setSt} options={Object.entries(STATUS).map(([k, v]) => [k, `${v.label}: ${v.help.toLowerCase()}`])} /></Field><Field label="What is it based on?" hint="For example a phone call, a work sample or a certificate you have seen."><textarea className="inp" value={note} onChange={(e) => setNote(e.target.value)} /></Field><span className="row"><Btn kind="pri s" disabled={!note.trim()} onClick={() => { act.correct(p.id, job.id, row.skill, { status: st, note: note.trim(), kind: 'correct' }); setMode(null); setNote(''); }}>Save correction</Btn><Btn kind="s" onClick={() => setMode(null)}>Cancel</Btn></span></div>
        : <div className="row">{!c && <Btn kind="s" icon="check" onClick={() => act.correct(p.id, job.id, row.skill, { status: row.status, note: '', kind: 'confirm' })}>I checked this</Btn>}<Btn kind="s" icon="edit" onClick={() => act.guard('correctAi') && setMode('edit')}>Correct</Btn>{c && <Btn kind="s" onClick={() => act.correct(p.id, job.id, row.skill, null)}>Remove my judgement</Btn>}</div>}
    </div>
  );
}

function Threads({ p, job, match }) {
  const { go, state } = useStore(); const [sel, setSel] = useState((match.rows.find((r) => r.status === 'evidenced') ?? match.rows[0])?.skill); const [hover, setHover] = useState(null); const active = hover ?? sel;
  const RH = 58, EH = 46;
  const ev = useMemo(() => { const m = new Map(); for (const r of match.rows) for (const e of r.evidence) { const k = e.line ?? 'added'; if (!m.has(k)) m.set(k, { line: e.line, text: e.kind === 'listed' ? (e.line ? 'Skills list' : 'Added by a reviewer') : e.text, kind: e.kind }); } return [...m.values()].sort((a, b) => (a.line ?? 999) - (b.line ?? 999)); }, [match]);
  const H = Math.max(match.rows.length * RH, ev.length * EH); const row = match.rows.find((r) => r.skill === sel) ?? match.rows[0]; const off = Math.max(0, (match.rows.length * RH - ev.length * EH) / 2);
  const mask = (x) => (state.settings.masking.hideNames ? maskText(x, { name: p.name }).text : x);
  const links = match.rows.flatMap((r, i) => [...new Set(r.evidence.map((e) => e.line ?? undefined))].map((l) => ({ r, i, k: ev.findIndex((e) => (e.line ?? undefined) === l) })));
  const activeLines = new Set(match.rows.find((r) => r.skill === active)?.evidence.map((e) => e.line) ?? []);
  return (
    <div className="cols" style={{ gridTemplateColumns: undefined }}>
      <div><div className="row between" style={{ marginBottom: 8 }}><h3>What the role asks for</h3><h3 className="hide-c">What the CV shows</h3></div>
        <div className="threads" onMouseLeave={() => setHover(null)}>
          <div>{match.rows.map((r) => <button key={r.skill} className="req" aria-pressed={sel === r.skill} onMouseEnter={() => setHover(r.skill)} onFocus={() => setHover(r.skill)} onBlur={() => setHover(null)} onClick={() => setSel(r.skill)}><Glyph s={r.status} /><span className="grow"><b>{skillLabel(r.skill)}</b><small>{r.level === 'required' ? 'Required' : 'Preferred'}{r.correction ? ', checked by a person' : ''}</small></span><small>{r.correction ? 'Reviewed' : confidenceBand(r.confidence, state.settings.thresholds)}</small></button>)}</div>
          <div className="wire"><svg viewBox={`0 0 120 ${H}`} height={H} preserveAspectRatio="none" aria-hidden="true">{[...links].sort((a, b) => (a.r.skill === active) - (b.r.skill === active)).map(({ r, i, k }) => { const y1 = i * RH + RH / 2, y2 = off + k * EH + EH / 2, on = r.skill === active; return <path key={`${r.skill}${k}`} d={`M0 ${y1} C60 ${y1} 60 ${y2} 120 ${y2}`} stroke={INK[r.status]} strokeWidth={on ? 5 : 2} opacity={on ? 1 : 0.22} strokeDasharray={r.status === 'transferable' ? '7 5' : undefined} vectorEffect="non-scaling-stroke" />; })}</svg></div>
          <div className="lines" style={{ paddingTop: off }}>{ev.map((e) => <div key={e.line ?? 'a'} className={`ev ${activeLines.has(e.line) ? 'on' : active ? 'dim' : ''}`}><span>{e.line ?? '+'}</span><span>{mask(e.text)}</span></div>)}</div>
        </div></div>
      <aside style={{ borderLeft: '1px solid var(--line)', paddingLeft: 28 }}><Detail key={row.skill + (row.correction?.at ?? '')} row={row} p={p} job={job} onLines={() => go('candidates', { id: p.id, tab: 'cv' })} /></aside>
    </div>
  );
}

function Matrix({ job, list, match, onOpen }) {
  const skills = [...job.required, ...job.preferred];
  return <div className="stack"><p className="muted" style={{ maxWidth: '72ch' }}>People are listed by name, never by score. Select a symbol to see the evidence behind it.</p><GlyphLegend />
    <div className="tbl" style={{ background: 'var(--paper)', border: '1px solid var(--line)', borderRadius: 8, padding: '4px 12px' }}><table className="matrix"><thead><tr><th scope="col">Candidate</th>{skills.map((s, i) => <th scope="col" key={s}>{skillLabel(s)}<br /><span className="small" style={{ fontWeight: 400 }}>{i < job.required.length ? 'required' : 'preferred'}</span></th>)}<th scope="col">Experience</th></tr></thead>
      <tbody>{list.map((p) => { const m = match(p.id, job.id); return <tr key={p.id}><th scope="row"><button className="link" onClick={() => onOpen(p.id)}>{p.displayName}</button><br /><span className="muted small" style={{ fontWeight: 400 }}>{stageLabel(p.app.stage)}</span></th>{m.rows.map((r) => <td key={r.skill}><button aria-label={`${p.displayName}, ${skillLabel(r.skill)}: ${STATUS[r.status].label}`} title={`${STATUS[r.status].label}${r.correction ? ', checked by a person' : ''}`} onClick={() => onOpen(p.id)}><Glyph s={r.status} size={20} /></button></td>)}<td>{m.experience.years} yrs</td></tr>; })}</tbody></table></div></div>;
}

function Semantic() {
  const [t, setT] = useState('Built semantische Suche with embeddings and ran model monitoring for service tickets'); const found = extractConcepts(t); const near = found.flatMap((f) => Object.entries(simOf(f.id)).filter(([k]) => !found.some((x) => x.id === k)).map(([k, v]) => ({ from: f.id, to: k, sim: v }))).sort((a, b) => b.sim - a.sim).slice(0, 7);
  return <div className="cols"><div className="stack"><p className="muted" style={{ maxWidth: '64ch' }}>Type a sentence from a CV in English or German. The demo finds skills behind the wording and shows which related skills it would treat as transferable.</p><textarea className="inp" aria-label="Sentence to analyse" rows={4} value={t} onChange={(e) => setT(e.target.value)} /><div className="row" style={{ gap: 6 }}>{['Monatsabschluss und Budgetplanung für drei Länder verantwortet', 'Ran Kafka and Docker in production, wrote Go services', 'Bedarfsprognose für 600 Bauteile, Abstimmung mit Lieferanten'].map((x) => <button key={x} className="tag line" style={{ whiteSpace: 'normal', textAlign: 'left' }} onClick={() => setT(x)}>{x}</button>)}</div></div>
    <div className="stack l"><div className="stack"><h3>Skills recognised</h3>{found.length ? <ul className="list">{found.map((f) => <li key={f.id} style={{ padding: '7px 0' }} className="row between"><b>{skillLabel(f.id)}</b><span className="muted">from “{f.term}”</span></li>)}</ul> : <p className="muted">Nothing recognised. The demo knows about 55 skills.</p>}</div>{near.length > 0 && <div className="stack"><h3>Related skills nearby</h3><ul className="stack" style={{ gap: 8 }}>{near.map((n) => <li key={n.from + n.to} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 90px 40px', gap: 12, alignItems: 'center' }}><span>{skillLabel(n.to)}</span><span className="bar"><i style={{ width: `${n.sim * 100}%`, background: 'var(--gold)' }} /></span><span className="num">{n.sim.toFixed(2)}</span></li>)}</ul></div>}</div></div>;
}
import { SKILLS } from '../data/skills.js';
const simOf = (id) => Object.fromEntries(SKILLS.map((s) => [s.id, similarity(id, s.id)]).filter(([k, v]) => k !== id && v >= 0.55));

export default function Matching({ route }) {
  const { state, personById, people, match, go } = useStore(); const jobs = state.jobs.filter((j) => state.applications.some((a) => a.jobId === j.id));
  const [jobId, setJob] = useState(jobs.some((j) => j.id === route.job) ? route.job : jobs[0]?.id); const [cid, setCid] = useState(route.id); const [view, setView] = useState(route.job && !route.id ? 'matrix' : 'evidence');
  useEffect(() => { if (route.job) setJob(route.job); if (route.id) { setCid(route.id); setView('evidence'); } }, [route.key]);
  const job = state.jobs.find((j) => j.id === jobId);
  const list = useMemo(() => state.applications.filter((a) => a.jobId === jobId && ACTIVE_STAGES.concat('hired').includes(a.stage)).map((a) => ({ ...personById[a.candidateId], app: a })).filter((p) => p.id).sort((a, b) => a.displayName.localeCompare(b.displayName)), [state.applications, jobId, personById]);
  const p = list.find((x) => x.id === cid) ?? list[0]; const m = p && match(p.id, jobId);
  return (
    <div className="tf-page stack l">
      <div className="row between top"><div><h1>Skills matching and evidence</h1><p className="muted" style={{ marginTop: 6, maxWidth: '70ch' }}>See what each CV shows for each requirement, and what still needs a question. This page supports your judgement. It does not score, rank or reject anyone.</p></div><Sim>Simulated matching, advisory only</Sim></div>
      <div className="row between"><div className="filters"><Field label="Role"><Select value={jobId} onChange={(v) => { setJob(v); setCid(null); }} options={jobs.map((j) => [j.id, j.title])} /></Field>{view === 'evidence' && p && <Field label="Candidate"><Select value={p.id} onChange={setCid} options={list.map((x) => [x.id, x.displayName])} /></Field>}</div><Seg label="View" value={view} onChange={setView} options={[['evidence', 'Evidence'], ['matrix', 'Compare candidates'], ['semantic', 'Try the skills reader']]} /></div>
      {view === 'semantic' ? <Semantic /> : !p ? <Empty title="Nobody is in process for this role" action={<Btn onClick={() => go('talent', { query: job.required })}>Search the talent pool</Btn>}>Add someone from the talent pool to compare evidence.</Empty> : view === 'matrix' ? <Matrix job={job} list={list} match={match} onOpen={(id) => { setCid(id); setView('evidence'); }} /> : <>
        <div className="row between sec" style={{ gap: 28 }}><div className="row nowrap"><Avatar p={p} size="lg" /><div><h2>{p.displayName}</h2><p className="muted">{p.headline}, {stageLabel(p.app.stage).toLowerCase()}</p></div></div>
          <div style={{ flex: '1 1 300px', maxWidth: 420 }} className="stack s"><Cover rows={m.rows} /><p className="small muted">{m.requiredEvidenced} of {m.requiredTotal} required and {m.preferredEvidenced} of {m.preferredTotal} preferred skills are evidenced.</p></div>
          <p className="small" style={{ maxWidth: 260 }}><b>{m.experience.years} years of dated experience</b><br /><span className="muted">{m.experience.status === 'evidenced' ? `The role asks for ${m.experience.needed}.` : `The role asks for ${m.experience.needed}. Check for missing dates or equivalent practice.`}</span></p></div>
        <Threads key={p.id + jobId} p={p} job={job} match={m} />
        <GlyphLegend />
        {m.toVerify.length > 0 && <div className="note row between" style={{ gap: 20 }}><span style={{ maxWidth: '76ch' }}><b>To clarify in conversation:</b> {m.toVerify.map(skillLabel).join(', ')}.</span><Btn kind="s" onClick={() => go('interviews', { schedule: p.id, job: jobId })}>Plan an interview</Btn></div>}
        <p className="basis">Read: job requirements, work experience, skills, certificates, projects and languages. Never read: name, photo, age, gender, nationality, address or school.</p></>}
    </div>
  );
}
