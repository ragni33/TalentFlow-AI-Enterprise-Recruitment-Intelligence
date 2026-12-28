import React, { useState } from 'react';
import { pct } from './ui.jsx';

/** Tapered funnel: band height is the share of people who reached each step. */
export function Funnel({ steps }) {
  const W = 1240, H = 210, w = W / steps.length, mid = 106, max = 150;
  const h = (s) => Math.max(3, s.fromStart * max);
  return (
    <div className="chart" style={{ overflowX: 'auto' }}><svg viewBox={`0 0 ${W} ${H + 34}`} style={{ minWidth: 900 }} role="img" aria-label={steps.map((s) => `${s.label}: ${s.count}`).join(', ')}>
      {steps.map((s, i) => { const a = h(s), b = h(steps[i + 1] ?? s), x = i * w; return (
        <g key={s.id}><title>{`${s.label}: ${s.count} people, ${pct(s.fromPrevious)} of the step before, ${pct(s.fromStart)} of all applications`}</title>
          <path d={`M${x} ${mid - a / 2} H${x + w * 0.45} C${x + w * 0.75} ${mid - a / 2} ${x + w * 0.75} ${mid - b / 2} ${x + w - 2} ${mid - b / 2} V${mid + b / 2} C${x + w * 0.75} ${mid + b / 2} ${x + w * 0.75} ${mid + a / 2} ${x + w * 0.45} ${mid + a / 2} H${x}Z`} fill={i === steps.length - 1 ? '#1F4A38' : '#8FA88B'} opacity={0.55 + i * 0.06} />
          <text x={x + 2} y={13} className="v" style={{ fontSize: 18 }}>{s.count.toLocaleString('en-GB')}</text><text x={x + 2} y={H - 2}>{s.label}</text>{i > 0 && <text x={x + 2} y={H + 17} className="v">{pct(s.fromPrevious)}<tspan style={{ fontWeight: 400 }}> of the step before</tspan></text>}
        </g>); })}
    </svg></div>
  );
}

/** Line with an optional forecast band. points: [{label, value, low?, high?, est?}] */
export function Line({ points, format = (v) => v.toFixed(0), min = 0, height = 220, color = '#1F7D57', unit = '', width = 640 }) {
  const [on, setOn] = useState(null);
  const W = width, H = height, L = 40, B = 28, T = 14;
  const top = Math.max(...points.map((p) => p.high ?? p.value)) * 1.1 || 1;
  const x = (i) => L + 8 + (i * (W - L - 24)) / Math.max(1, points.length - 1);
  const y = (v) => T + (1 - (v - min) / (top - min)) * (H - T - B);
  const real = points.filter((p) => !p.est), est = points.filter((p) => p.est);
  const path = (ps, off) => ps.map((p, i) => `${i ? 'L' : 'M'}${x(i + off)} ${y(p.value)}`).join('');
  const k = Math.max(0, real.length - 1);
  const band = est.length ? [real.at(-1), ...est] : [];
  const every = points.length > 13 ? 3 : points.length > 7 ? 2 : 1;
  return (
    <div className="chart" onMouseLeave={() => setOn(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={points.map((p) => `${p.label} ${format(p.value)}${p.est ? ' (forecast)' : ''}`).join(', ')}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setOn(Math.max(0, Math.min(points.length - 1, Math.round(((px - L - 8) / (W - L - 24)) * (points.length - 1))))); }}>
        {[0, 0.5, 1].map((t) => { const v = min + (top - min) * t * 0.92; return <g key={t}><line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke="#E6DCC7" /><text x={L - 7} y={y(v) + 4} textAnchor="end">{format(v)}</text></g>; })}
        {band.length > 0 && <path d={`${band.map((p, i) => `${i ? 'L' : 'M'}${x(k + i)} ${y(p.high ?? p.value)}`).join('')}${[...band].reverse().map((p, i) => `L${x(k + band.length - 1 - i)} ${y(p.low ?? p.value)}`).join('')}Z`} fill="#F1DDAA" opacity=".75" />}
        <path d={path(real, 0)} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
        {band.length > 0 && <path d={path(band, k)} fill="none" stroke="#8A6212" strokeWidth="2.2" strokeDasharray="5 5" />}
        {points.map((p, i) => i % every === 0 && <text key={i} x={x(i)} y={H - 7} textAnchor="middle">{p.label}</text>)}
        <circle cx={x(k)} cy={y(real.at(-1).value)} r="4.5" fill={color} stroke="#FBF7EE" strokeWidth="2" />
        {on !== null && <><line x1={x(on)} x2={x(on)} y1={T} y2={H - B} stroke="#8FA88B" /><circle cx={x(on)} cy={y(points[on].value)} r="5" fill={points[on].est ? '#8A6212' : color} stroke="#FBF7EE" strokeWidth="2" /></>}
      </svg>
      {on !== null && <div className="tip" style={{ left: `${Math.min(86, Math.max(14, (x(on) / W) * 100))}%`, top: `${(y(points[on].value) / H) * 100}%` }}>{points[on].label}: <b>{format(points[on].value)}{unit}</b>{points[on].est && <><br />Illustrative, {format(points[on].low)} to {format(points[on].high)}</>}</div>}
    </div>
  );
}

/** Horizontal bars with direct labels. rows: [{key,label,value,note,color,mark}] */
export function Bars({ rows, format = (v) => v, max, markLabel, onPick }) {
  const top = max ?? Math.max(1, ...rows.map((r) => Math.max(r.value, r.mark ?? 0)));
  return (
    <ul className="stack" style={{ gap: 11 }}>
      {rows.map((r) => (
        <li key={r.key} style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 38%) minmax(0,1fr) auto', gap: 12, alignItems: 'center' }}>
          {onPick ? <button type="button" className="link clip" style={{ fontWeight: 500 }} onClick={() => onPick(r)}>{r.label}</button> : <span className="clip" title={r.label}>{r.label}</span>}
          <span style={{ position: 'relative', height: 14 }} title={`${r.label}: ${format(r.value)}${r.mark !== undefined ? `, ${markLabel} ${format(r.mark)}` : ''}`}>
            <span style={{ position: 'absolute', inset: 0, width: `${(r.value / top) * 100}%`, background: r.color ?? 'var(--c1)', borderRadius: '0 4px 4px 0', minWidth: r.value ? 3 : 0 }} />
            {r.mark !== undefined && <span style={{ position: 'absolute', left: `${(r.mark / top) * 100}%`, top: -4, bottom: -4, width: 2, background: 'var(--ink)' }} />}
          </span>
          <span style={{ minWidth: 52, textAlign: 'right', fontWeight: 600 }}>{format(r.value)}{r.note && <span className="muted" style={{ fontWeight: 400 }}> {r.note}</span>}</span>
        </li>))}
    </ul>
  );
}

const RAMP = ['#EEF2E8', '#CFDCCA', '#A9C1A7', '#7BA184', '#4A7C62', '#1F4A38'];
export function Heat({ columns, rows, format = (v) => v, corner, max }) {
  const top = max ?? Math.max(...rows.flatMap((r) => r.cells));
  return (
    <div className="tbl"><table className="heat"><thead><tr><th scope="col" style={{ textAlign: 'left' }}>{corner}</th>{columns.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r.label}><th scope="row">{r.label}</th>{r.cells.map((v, i) => { const k = Math.min(5, Math.floor((v / (top || 1)) * 5.99)); return <td key={i}><span title={`${r.label}, ${columns[i]}: ${format(v)}`} style={{ background: v ? RAMP[k] : '#F6F1E4', color: k > 3 ? '#FBF7EE' : '#1F2A24' }}>{format(v)}</span></td>; })}</tr>)}</tbody></table></div>
  );
}

/** Need against supply for each skill, joined by a line that shows the gap. */
export function Dumbbell({ rows, leftLabel, rightLabel }) {
  const top = Math.max(...rows.flatMap((r) => [r.need, r.have])) + 0.5;
  const x = (v) => `${(v / top) * 100}%`;
  return (
    <div className="stack">
      <div className="legend"><span><i style={{ background: 'var(--c3)', borderRadius: '50%' }} />{leftLabel}</span><span><i style={{ background: 'var(--c1)', borderRadius: '50%' }} />{rightLabel}</span></div>
      {rows.map((r) => (
        <div key={r.key} style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 38%) minmax(0,1fr) 64px', gap: 14, alignItems: 'center' }} title={`${r.label}: ${r.need} needed, ${r.have} available`}>
          <span className="clip">{r.label}</span>
          <span style={{ position: 'relative', height: 16, margin: '0 8px' }}>
            <span style={{ position: 'absolute', top: 7.5, height: 1, left: 0, right: 0, background: 'var(--line)' }} /><span style={{ position: 'absolute', top: 6, height: 4, left: x(Math.min(r.need, r.have)), width: x(Math.abs(r.need - r.have)), background: r.gap > 0 ? '#E3B7A3' : '#B9D0BC' }} />
            {[[r.have, 'var(--c1)', 14], [r.need, 'var(--c3)', r.need === r.have ? 8 : 14]].map(([v, c, d]) => <span key={c} style={{ position: 'absolute', left: x(v), top: 8 - d / 2, width: d, height: d, marginLeft: -d / 2, borderRadius: '50%', background: c, border: '2px solid var(--ivory)' }} />)}
          </span>
          <span className="num small" style={{ color: r.gap > 0 ? '#8a3a20' : 'var(--ink-2)', fontWeight: 600 }}>{r.gap > 0 ? `${r.gap} short` : 'covered'}</span>
        </div>))}
    </div>
  );
}
