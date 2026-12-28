import React, { useEffect, useRef, useState } from 'react';
import { STATUS } from '../logic/matching.js';

export const LogoMark = ({ size = 34 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40" fill="none">
    <path d="M4 8 C17 8 15 20 29 20" stroke="#DFE8DA" strokeWidth="4" strokeLinecap="round" /><path d="M4 20 H29" stroke="#FBF7EE" strokeWidth="4" strokeLinecap="round" />
    <path d="M4 32 C17 32 15 20 29 20" stroke="#D9B35F" strokeWidth="4" strokeLinecap="round" /><circle cx="34" cy="20" r="4" fill="#D98463" />
  </svg>
);
const P = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 4 4', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Zm4 4h4', menu: 'M4 7h16M4 12h16M4 17h16', x: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14',
  check: 'm5 12.5 4.5 4.5L19 7.5', left: 'm14.5 6-6 6 6 6', right: 'm9.5 6 6 6-6 6', edit: 'M5 19h3.5L19 8.5 15.5 5 5 15.5V19Z', spark: 'M12 4v5m0 6v5M4 12h5m6 0h5', down: 'M12 5v11m-5-4.5L12 16l5-4.5M5 20h14', clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v4.5l3 2', link: 'M7 17 17 7m-7 0h7v7',
};
export const Icon = ({ n, size = 20, ...p }) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...p}><path d={P[n]} /></svg>;

/** The four evidence states differ in shape and fill as well as color. */
export const Glyph = ({ s, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" role="img" aria-label={STATUS[s].label} style={{ flex: 'none' }}>
    {s === 'evidenced' && <circle cx="10" cy="10" r="8" fill="#1F4A38" />}
    {s === 'stated' && <><circle cx="10" cy="10" r="7" fill="none" stroke="#1F4A38" strokeWidth="2" /><path d="M10 3 A7 7 0 0 1 10 17 Z" fill="#1F4A38" /></>}
    {s === 'transferable' && <path d="M10 2 18 10 10 18 2 10Z" fill="#D9B35F" stroke="#7A5A14" strokeWidth="1.5" />}
    {s === 'missing' && <circle cx="10" cy="10" r="7" fill="none" stroke="#A34A2F" strokeWidth="2" strokeDasharray="3 3" />}
  </svg>
);
export const GlyphLegend = () => <div className="legend">{Object.entries(STATUS).map(([k, v]) => <span key={k} className="row nowrap" style={{ gap: 6 }} title={v.help}><Glyph s={k} size={14} />{v.label}</span>)}</div>;

export const Sim = ({ children = 'Simulated AI' }) => <span className="sim"><svg aria-hidden="true" width="13" height="13" viewBox="0 0 14 14"><rect x="1" y="1" width="12" height="12" rx="3" fill="none" stroke="#B9831A" strokeWidth="1.5" strokeDasharray="2.6 2" /></svg>{children}</span>;
export const Avatar = ({ p, size = '' }) => <span className={`tf-av ${size}`} aria-hidden="true">{p.initials ?? p.name.split(' ').map((x) => x[0]).slice(0, 2).join('')}</span>;
export const Btn = ({ kind = '', icon, busy, children, ...p }) => <button type="button" className={`btn ${kind}`} {...p} disabled={busy || p.disabled}>{busy ? <span className="spin" /> : icon && <Icon n={icon} size={17} />}{children}</button>;
export const Field = ({ label, hint, children, ...p }) => <label className="fld" {...p}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
export const Select = ({ value, onChange, options, all, label, ...p }) => <select className="inp" aria-label={label} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...p}>{all && <option value="">{all}</option>}{options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}</select>;
export const Seg = ({ value, onChange, options, label }) => <div className="seg" role="group" aria-label={label}>{options.map(([v, l]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>;
export const Tabs = ({ value, onChange, options }) => <div className="tabs" role="tablist">{options.map(([v, l]) => <button key={v} type="button" role="tab" aria-selected={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>;
export const Switch = ({ on, onChange, title, help, disabled }) => <button type="button" role="switch" aria-checked={!!on} className="switch" disabled={disabled} onClick={() => onChange(!on)}><span><b>{title}</b>{help && <small>{help}</small>}</span><i aria-hidden="true" /></button>;
export const Empty = ({ title, children, action }) => <div className="empty"><h3>{title}</h3><p>{children}</p>{action}</div>;
export const Loading = ({ children }) => <div className="loading" role="status"><span className="spin" />{children}</div>;
export const Failure = ({ error, retry }) => <div className="note terra stack" role="alert"><span>{error.message}</span>{retry && <span><Btn kind="s" onClick={retry}>Try again</Btn></span>}</div>;

/** Runs a simulated service call and exposes loading, error and retry. */
export function useCall() {
  const [s, set] = useState({ busy: false, error: null, retry: null });
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = async (fn, done) => {
    set({ busy: true, error: null, retry: null });
    try { const r = await fn(); if (!alive.current) return; set({ busy: false, error: null, retry: null }); done(r); } catch (error) { if (alive.current) set({ busy: false, error, retry: () => run(fn, done) }); }
  };
  return { ...s, run };
}

export function Dialog({ title, children, footer, onClose, wide, side }) {
  const box = useRef(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    (box.current.querySelector('input,select,textarea') ?? box.current.querySelector('button'))?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  const keys = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close.current(); }
    if (e.key === 'Tab') { const f = [...box.current.querySelectorAll('button:not(:disabled),input,select,textarea')]; if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
  };
  return (
    <div className={`tf-veil ${side ? 'right' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={keys}>
      {side ? <aside ref={box} className="tf-drawer" role="dialog" aria-modal="true" aria-label={title}>{children}</aside> : (
        <div ref={box} className={`tf-dialog ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
          <header><h2>{title}</h2><button type="button" className="tf-icon" aria-label="Close" onClick={onClose}><Icon n="x" /></button></header>
          <div className="in">{children}</div>{footer && <footer>{footer}</footer>}
        </div>)}
    </div>
  );
}
export const Confirm = ({ title, children, confirm, danger, onConfirm, onClose, disabled }) => <Dialog title={title} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind={danger ? 'warn' : 'pri'} disabled={disabled} onClick={() => { onConfirm(); onClose(); }}>{confirm}</Btn></>}>{children}</Dialog>;

export function download(name, text, type = 'text/csv') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const csv = (rows) => rows.map((r) => r.map((x) => { const v = String(x ?? ''); return `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`; }).join(',')).join('\n');
export const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;
export const money = (n, c) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n);
