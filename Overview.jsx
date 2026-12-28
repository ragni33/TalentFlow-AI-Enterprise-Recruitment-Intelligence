import React, { useMemo, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { Btn, Icon, Sim, pct } from '../components/ui.jsx';
import { Bars, Funnel } from '../components/charts.jsx';
import { ACTIVE_STAGES, STAGES, detectBottlenecks, stageLabel } from '../logic/pipeline.js';
import { adminSavings, funnel, offerAcceptance, timeToHire } from '../logic/analytics.js';
import { buildRecommendations } from '../ai/recommendations.js';
import { confidenceBand } from '../logic/matching.js';
import { DAY, fmtDay, fmtTime, now } from '../logic/time.js';

export const OFFICE_COLOR = { ber: '#1F4A38', muc: '#8FA88B', ams: '#D9B35F', lon: '#5B7F95' };
export const MINUTES = { cvs: 9, comparisons: 14, drafts: 35, scheduling: 12 };
export const activity = (state) => ({ cvs: state.applications.length, comparisons: state.applications.filter((a) => a.stage !== 'received').length, drafts: state.jobs.length, scheduling: state.interviews.length });

/** The signature view: four office streams meet and flow through the hiring stages. Band height equals people. */
function River({ apps, jobById, offices, bottlenecks, onPick }) {
  const W = 1360, H = 330, x0 = 210, step = (W - x0) / 6, unit = 3.1, mid = 158;
  const count = (stage, off) => apps.filter((a) => a.stage === stage && (!off || jobById[a.jobId]?.office === off)).length;
  const totals = ACTIVE_STAGES.map((s) => count(s));
  // Width at a stage = people in that stage or a later one: the river narrows as people leave it behind.
  const wide = (i, off) => ACTIVE_STAGES.slice(i).reduce((t, s) => t + count(s, off), 0) * unit;
  const ids = offices.map((o) => o.id).filter((o) => wide(0, o) > 0);
  const top = (i, k) => mid - wide(i) / 2 + ids.slice(0, k).reduce((t, o) => t + wide(i, o), 0);
  const srcTotal = ids.reduce((t, o) => t + wide(0, o), 0);
  const spread = (H - 40 - srcTotal) / Math.max(1, ids.length - 1);
  let acc = 6;
  const src = ids.map((o) => { const y = acc; acc += wide(0, o) + Math.max(8, Math.min(26, spread)); return y; });
  return (
    <svg className="river" viewBox={`0 0 ${W} ${H + 62}`} role="group" aria-label="People in process by stage and office">
      {ids.map((o, k) => {
        const pts = [[118, src[k], wide(0, o)], ...ACTIVE_STAGES.map((_, i) => [x0 + i * step + 20, top(i, k), wide(i, o)]), [W, top(5, k), wide(5, o)]];
        const up = pts.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = pts[i - 1]; const c = (px + x) / 2; return `C${c} ${py} ${c} ${y} ${x} ${y}`; }).join('');
        const back = [...pts].reverse().map(([x, y, w], i, a) => { if (!i) return `L${x} ${y + w}`; const [px, py, pw] = a[i - 1]; const c = (px + x) / 2; return `C${c} ${py + pw} ${c} ${y + w} ${x} ${y + w}`; }).join('');
        const off = offices.find((q) => q.id === o);
        return <g key={o}><path d={`${up}${back}Z`} fill={OFFICE_COLOR[o] ?? '#8FA88B'} stroke="#FBF7EE" strokeWidth="1.5"><title>{`${off.city}: ${wide(0, o) / unit} people in process`}</title></path><text x="106" y={src[k] + wide(0, o) / 2 - 1} textAnchor="end" style={{ fontSize: 15, fontWeight: 600 }}>{off.city}</text><text x="106" y={src[k] + wide(0, o) / 2 + 17} textAnchor="end" style={{ fontSize: 14, fill: '#535E53' }}>{wide(0, o) / unit} people</text></g>;
      })}
      {ACTIVE_STAGES.map((s, i) => { const x = x0 + i * step + 20, b = bottlenecks.find((q) => q.stage === s); return (
        <g key={s} className="hit" role="button" tabIndex={0} aria-label={`${stageLabel(s)}: ${totals[i]} people, median wait ${Math.round(b.median)} days`} onClick={() => onPick(s)} onKeyDown={(e) => e.key === 'Enter' && onPick(s)}>
          <rect x={x - 12} y="0" width={step - 8} height={H + 60} rx="8" fill="transparent" />
          <line x1={x} x2={x} y1={mid - wide(i) / 2 - 5} y2={H - 26} stroke={b.bottleneck ? '#A34A2F' : '#1F2A24'} strokeWidth={b.bottleneck ? 3 : 1} strokeDasharray={b.bottleneck ? undefined : '2 4'} />
          <text x={x} y={H + 4} style={{ fontFamily: 'var(--serif)', fontSize: 32 }}>{totals[i]}</text><text x={x} y={H + 27} style={{ fontSize: 15, fontWeight: 600 }}>{STAGES[i].label.replace('Application received', 'New applications').replace('Hiring manager', 'Manager')}</text>
          <text x={x} y={H + 47} style={{ fontSize: 14, fill: b.bottleneck ? '#8A3A20' : '#535E53', fontWeight: b.bottleneck ? 600 : 400 }}>{Math.round(b.median)} {Math.round(b.median) === 1 ? 'day' : 'days'}, target {b.target}</text>
        </g>); })}
    </svg>
  );
}

export default function Overview() {
  const { state, rows, jobById, deptById, officeById, personById, go } = useStore();
  const [basis, setBasis] = useState(false);
  const at = now();
  const d = useMemo(() => {
    const active = state.applications.filter((a) => ACTIVE_STAGES.includes(a.stage)); const open = state.jobs.filter((j) => j.status === 'open');
    return { active, open, seats: open.reduce((t, j) => t + Math.max(0, j.target - j.hired), 0), bottlenecks: detectBottlenecks(state.applications, state.settings.sla, at), recs: buildRecommendations(state, at), hire: timeToHire(rows), offers: offerAcceptance(rows), funnel: funnel(rows), saved: adminSavings(activity(state), MINUTES) };
  }, [state, rows]);
  const review = d.active.filter((a) => ['received', 'recruiter', 'manager'].includes(a.stage)).length;
  const soon = state.interviews.filter((i) => i.status === 'scheduled' && i.start > at && i.start < at + 14 * DAY).sort((a, b) => a.start - b.start);
  const pick = (stage) => go('pipeline', { focus: stage });
  const figs = [
    ['Active job openings', d.open.length, `${d.seats} seats still to fill`], ['Applications received', rows.length.toLocaleString('en-GB'), 'since January 2026'], ['Candidates in review', review, 'before the first interview'], ['Interviews planned', soon.length, 'in the next 14 days'],
    ['Average time to hire', `${Math.round(d.hire.mean)} days`, `${d.hire.n} hires, median ${Math.round(d.hire.median)}`], ['Offer acceptance', pct(d.offers.rate), `${d.offers.accepted} of ${d.offers.decided} decided offers`], ['Applications that end in a hire', pct(d.funnel.at(-1).fromStart, 1), `${d.funnel.at(-1).count} hires`], ['Administrative time saved', `${Math.round(d.saved.hours)} hours`, 'Estimate, see how it is calculated', 1],
  ];
  const milestones = [
    ...soon.slice(0, 3).map((i) => ({ at: i.start, t: `Interview for ${jobById[i.jobId].title}`, s: `${personById[i.candidateId]?.displayName}, ${fmtTime(i.start)} Berlin time`, go: () => go('interviews', { id: i.id }) })),
    ...state.applications.filter((a) => a.stage === 'offer').sort((a, b) => a.stageSince - b.stageSince).slice(0, 2).map((a) => ({ at: Math.max(at + DAY, a.stageSince + state.settings.sla.offer * DAY), t: `Offer reply target, ${jobById[a.jobId].title}`, s: personById[a.candidateId]?.displayName, go: () => go('pipeline', { id: a.id }) })),
    ...state.privacyRequests.filter((r) => r.status === 'open').slice(0, 1).map((r) => ({ at: r.received + 30 * DAY, t: `${r.type} request due`, s: `Request ${r.id}`, go: () => go('governance', { focus: 'privacy' }) })),
  ].sort((a, b) => a.at - b.at);
  const offices = state.offices.filter((o) => o.active).map((o) => { const js = state.jobs.filter((j) => j.office === o.id && j.status !== 'draft'); return { ...o, hired: js.reduce((t, j) => t + j.hired, 0), offers: d.active.filter((a) => a.stage === 'offer' && jobById[a.jobId].office === o.id).length, target: js.reduce((t, j) => t + j.target, 0) }; });
  return (
    <div className="tf-page stack xl">
      <div className="row between top" style={{ gap: 20 }}><div><h1>{d.active.length} people are in process for {d.seats} open seats</h1><p className="muted" style={{ marginTop: 6, maxWidth: '64ch' }}>Four offices feed one hiring process. Terracotta marks the stages where people wait longer than planned.</p></div><div className="row"><Btn icon="plus" onClick={() => go('jobs', { create: true })}>New requisition</Btn><Btn kind="pri" onClick={() => go('pipeline')}>Open pipeline</Btn></div></div>
      <div className="hide-c"><River apps={d.active} jobById={jobById} offices={state.offices} bottlenecks={d.bottlenecks} onPick={pick} /></div>
      <div className="only-c" style={{ display: undefined }}><div style={{ width: '100%' }}><Bars rows={ACTIVE_STAGES.map((s) => { const b = d.bottlenecks.find((x) => x.stage === s); return { key: s, label: STAGES.find((x) => x.id === s).short, value: d.active.filter((a) => a.stage === s).length, color: b.bottleneck ? 'var(--c3)' : 'var(--c1)', note: `waiting ${Math.round(b.median)} d` }; })} onPick={(r) => pick(r.key)} /><p className="muted small mt">People per stage and median days waiting. Terracotta stages exceed their target.</p></div></div>
      <section aria-label="Key figures"><div className="figs">{figs.map(([l, v, s, est]) => <div key={l}><span>{l}</span><strong>{v}</strong>{est ? <button className="link small" onClick={() => setBasis(!basis)}>{s}</button> : <small>{s}</small>}</div>)}</div>
        {basis && <div className="note gold mt"><b>Estimate, not a measurement.</b> {d.saved.items.map((i) => `${i.count} ${{ cvs: 'CVs read', comparisons: 'comparisons prepared', drafts: 'job drafts', scheduling: 'interviews planned' }[i.key]} × ${i.minutes} min`).join(', ')}. The minutes are assumptions for this demo.</div>}
        <p className="basis mt">All figures are illustrative. They are calculated from the synthetic records in this demo, not from a real company.</p></section>
      <div className="cols">
        <section><div className="row between"><h2>What needs attention</h2><Sim>Simulated recommendations</Sim></div>
          <ul className="list" style={{ marginTop: 6 }}>{d.recs.map((r) => <li key={r.id} className="rec"><h3>{r.title}</h3><Btn kind="s" onClick={() => { const { screen, ...p } = r.to; go(screen, p); }}>{r.action}</Btn><p>{r.detail}</p><p className="muted small">Based on {r.basis[0].toLowerCase() + r.basis.slice(1)}. {confidenceBand(r.confidence, state.settings.thresholds)} confidence.</p></li>)}</ul></section>
        <section><h2>Coming up</h2>{milestones.length ? <ul className="time" style={{ marginTop: 10 }}>{milestones.map((m, i) => <li key={i}><span className="d">{fmtDay(m.at)}</span><span className="e"><button style={{ fontWeight: 600 }} onClick={m.go}>{m.t}</button><br /><span className="muted small">{m.s}</span></span></li>)}</ul> : <p className="muted mt">Nothing planned in the next two weeks.</p>}</section>
      </div>
      <div className="cols even">
        <section className="stack l"><h2>Open positions by department</h2><Bars rows={state.departments.filter((x) => x.active).map((x) => ({ key: x.id, label: x.name, value: d.open.filter((j) => j.department === x.id).reduce((t, j) => t + Math.max(0, j.target - j.hired), 0) })).sort((a, b) => b.value - a.value)} onPick={(r) => go('jobs', { department: r.key })} /></section>
        <section className="stack l"><h2>Hiring progress by office</h2><div className="tbl"><table><thead><tr><th scope="col">Office</th><th scope="col" className="num">Hired</th><th scope="col" className="num">Offers out</th><th scope="col" className="num">Planned</th><th scope="col" style={{ width: '34%', paddingLeft: 14 }}>Progress</th></tr></thead><tbody>{offices.map((o) => <tr key={o.id}><th scope="row">{o.city}<br /><span className="muted small" style={{ fontWeight: 400 }}>{fmtTime(at, o.tz)} local time</span></th><td className="num">{o.hired}</td><td className="num">{o.offers}</td><td className="num">{o.target}</td><td style={{ paddingLeft: 14, verticalAlign: 'middle' }}><div className="bar" title={`${o.hired} hired, ${o.offers} offers out, ${o.target} planned`}><i style={{ width: `${(o.hired / (o.target || 1)) * 100}%`, background: 'var(--forest)' }} /><i style={{ width: `${Math.min(1, o.offers / (o.target || 1)) * 100}%`, background: 'var(--sage)' }} /></div></td></tr>)}</tbody></table></div><div className="legend"><span><i style={{ background: 'var(--forest)' }} />Hired</span><span><i style={{ background: 'var(--sage)' }} />Offer out, not yet decided</span></div></section>
      </div>
      <section className="stack l"><div className="row between"><h2>From application to hire</h2><button className="link" onClick={() => go('analytics')}>Open analytics</button></div><Funnel steps={d.funnel} /></section>
    </div>
  );
}
