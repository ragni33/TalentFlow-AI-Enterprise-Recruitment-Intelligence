import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { StoreProvider, useStore } from './state/store.jsx';
import { Avatar, Btn, Dialog, Icon, LogoMark } from './components/ui.jsx';
import { textMatch } from './logic/search.js';
import { now, fmtDay, fmtStamp } from './logic/time.js';
import Overview from './screens/Overview.jsx';
import Jobs from './screens/Jobs.jsx';
import Candidates from './screens/Candidates.jsx';
import Matching from './screens/Matching.jsx';
import Pipeline from './screens/Pipeline.jsx';
import Interviews from './screens/Interviews.jsx';
import TalentPool from './screens/TalentPool.jsx';
import Analytics from './screens/Analytics.jsx';
import Governance from './screens/Governance.jsx';
import Settings from './screens/Settings.jsx';

const NAV = [
  ['overview', 'Overview', Overview], ['jobs', 'Requisitions', Jobs], ['candidates', 'Candidates', Candidates], ['matching', 'Skills matching', Matching], ['pipeline', 'Pipeline', Pipeline],
  ['interviews', 'Interviews', Interviews], ['talent', 'Talent pool', TalentPool], ['analytics', 'Analytics', Analytics], ['governance', 'Responsible AI', Governance], ['settings', 'Settings', Settings],
];
const FIXED = new Set(['jobs', 'candidates', 'pipeline', 'settings']);

class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() { return this.state.error ? <div className="tf-page"><div className="note terra stack" role="alert"><h3>This screen ran into a problem</h3><p>{this.state.error.message}. Your data is still saved.</p><span><Btn onClick={() => { this.setState({ error: null }); this.props.home(); }}>Back to the overview</Btn></span></div></div> : this.props.children; }
}

function usePopover() {
  const [open, setOpen] = useState(false); const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const out = (e) => { const path = e.composedPath?.() ?? []; if (!path.includes(ref.current)) setOpen(false); };
    document.addEventListener('mousedown', out); return () => document.removeEventListener('mousedown', out);
  }, [open]);
  return { open, setOpen, ref, onKeyDown: (e) => e.key === 'Escape' && setOpen(false) };
}

function Finder({ onDone }) {
  const { people, state, go } = useStore(); const [q, setQ] = useState(''); const pop = usePopover();
  const hits = useMemo(() => (q.trim().length < 2 ? null : {
    people: people.filter((p) => textMatch(q, p.searchName, p.headline, p.id)).slice(0, 5), jobs: state.jobs.filter((j) => textMatch(q, j.title, j.id)).slice(0, 4), screens: NAV.filter(([, l]) => textMatch(q, l)).slice(0, 3),
  }), [q, people, state.jobs]);
  const pick = (...a) => { go(...a); setQ(''); pop.setOpen(false); onDone?.(); };
  return (
    <div className="tf-find" ref={pop.ref} onKeyDown={pop.onKeyDown} style={onDone ? { display: 'block', margin: '0 0 12px' } : undefined}>
      <Icon n="search" size={17} />
      <input aria-label="Search people, requisitions and screens" placeholder="Search people, roles, screens" value={q} onFocus={() => pop.setOpen(true)} onChange={(e) => { setQ(e.target.value); pop.setOpen(true); }} />
      {pop.open && hits && <div className="tf-pop" style={{ left: 0, width: '100%' }}>
        {hits.people.length > 0 && <h4>People</h4>}{hits.people.map((p) => <button key={p.id} className="opt" onClick={() => pick('candidates', { id: p.id })}><Avatar p={p} size="s" /><span><b>{p.displayName}</b><br /><span className="muted small">{p.headline}</span></span></button>)}
        {hits.jobs.length > 0 && <h4>Requisitions</h4>}{hits.jobs.map((j) => <button key={j.id} className="opt" onClick={() => pick('jobs', { id: j.id })}><span><b>{j.title}</b><br /><span className="muted small">{j.id}</span></span></button>)}
        {hits.screens.length > 0 && <h4>Screens</h4>}{hits.screens.map(([id, l]) => <button key={id} className="opt" onClick={() => pick(id)}>{l}</button>)}
        {!hits.people.length && !hits.jobs.length && !hits.screens.length && <p className="muted" style={{ padding: 12 }}>Nothing found for “{q}”. Try a name, a job title or a requisition number.</p>}
      </div>}
    </div>
  );
}

function Shell() {
  const { state, route, go, act, toasts } = useStore();
  const bell = usePopover(), me = usePopover(); const [menu, setMenu] = useState(false);
  const Screen = NAV.find(([id]) => id === route.screen)?.[2] ?? Overview;
  const unread = state.notifications.filter((n) => !n.read).length;
  const main = useRef(null), nav = useRef(null);
  useEffect(() => { if (main.current) main.current.scrollTop = 0; const b = nav.current?.querySelector('[aria-current]'); if (b && nav.current) nav.current.scrollLeft = b.offsetLeft - 120; }, [route.key, route.screen]);
  const role = state.settings.roles.find((r) => r.id === state.role);
  return (
    <div className="tf"><div className="tf-frame">
      <header className="tf-bar">
        <button type="button" className="tf-logo" aria-label="TalentFlow AI, go to overview" onClick={() => go('overview')}><LogoMark /><span><b>Talent<em>Flow</em></b><sup>AI</sup></span></button>
        <Finder /><span className="sp only-c" />
        <div className="tf-rel" ref={bell.ref} onKeyDown={bell.onKeyDown}>
          <button type="button" className="tf-icon" aria-label={`Notifications, ${unread} unread`} aria-expanded={bell.open} onClick={() => bell.setOpen(!bell.open)}><Icon n="bell" />{unread > 0 && <span className="tf-dot">{unread}</span>}</button>
          {bell.open && <div className="tf-pop"><div className="row between"><h4>Notifications</h4>{unread > 0 && <button className="link small" style={{ padding: '6px 10px' }} onClick={act.readAll}>Mark all as read</button>}</div>
            {state.notifications.length ? state.notifications.map((n) => <button key={n.id} className="opt" onClick={() => { act.read(n.id); bell.setOpen(false); if (n.to) { const { screen, ...rest } = n.to; go(screen, rest); } }}><span style={{ width: 8, height: 8, borderRadius: 4, marginTop: 7, flex: 'none', background: n.read ? 'transparent' : 'var(--terra)' }} /><span><span style={{ fontWeight: n.read ? 400 : 600 }}>{n.text}</span><br /><span className="muted small">{fmtStamp(n.at)}</span></span></button>) : <p className="muted" style={{ padding: 12 }}>No notifications.</p>}</div>}
        </div>
        <div className="tf-rel" ref={me.ref} onKeyDown={me.onKeyDown}>
          <button type="button" className="tf-me" aria-expanded={me.open} aria-label="Demonstration profile of Ragni Chawala" onClick={() => me.setOpen(!me.open)}><span className="tf-av gold" aria-hidden="true">RC</span><span className="who">Ragni Chawala<span>{state.role === 'admin' ? 'Demo Administrator' : `Preview: ${role.name}`}</span></span></button>
          {me.open && <div className="tf-pop"><div style={{ padding: '8px 10px' }}><b>Ragni Chawala</b><p className="muted small">Demonstration profile. Nobody is signed in, and there is no real account.</p></div><h4>Preview the app as</h4>
            {state.settings.roles.map((r) => <button key={r.id} className="opt" aria-pressed={state.role === r.id} onClick={() => { act.setRole(r.id); me.setOpen(false); }}><span style={{ width: 18 }}>{state.role === r.id && <Icon n="check" size={17} />}</span>{r.name}</button>)}
            <div style={{ borderTop: '1px solid var(--line-soft)', marginTop: 6, paddingTop: 6 }}><button className="opt" onClick={() => { me.setOpen(false); go('settings', { focus: 'demo' }); }}>Reset demo data</button></div></div>}
        </div>
        <button type="button" className="tf-icon only-c" style={{ placeItems: 'center', justifyContent: 'center', alignItems: 'center' }} aria-label="Open menu" onClick={() => setMenu(true)}><Icon n="menu" size={24} /></button>
      </header>
      <nav className="tf-nav" aria-label="Main" ref={nav}>{NAV.map(([id, label]) => <button key={id} type="button" aria-current={route.screen === id ? 'page' : undefined} onClick={() => go(id)}>{label}</button>)}<span className="tf-proto">Prototype with synthetic data, demo date {fmtDay(now())}</span></nav>
      <main className={`tf-main ${FIXED.has(route.screen) ? 'fixed' : ''}`} ref={main}><Boundary key={route.screen} home={() => go('overview')}><Screen key={route.screen} route={route} /></Boundary></main>
    </div>
      {menu && <Dialog side title="Menu" onClose={() => setMenu(false)}><div className="row between"><h2>Menu</h2><button className="tf-icon" aria-label="Close menu" onClick={() => setMenu(false)}><Icon n="x" /></button></div>
        <ul className="list mt">{NAV.map(([id, l]) => <li key={id}><button style={{ width: '100%', padding: '13px 4px', fontWeight: route.screen === id ? 700 : 500, fontSize: 16, color: route.screen === id ? 'var(--forest)' : undefined }} onClick={() => { go(id); setMenu(false); }}>{l}</button></li>)}</ul><p className="muted small mt">Interactive prototype with synthetic data. Demo date: {fmtDay(now())}.</p></Dialog>}
      <div className="tf-toasts" role="status" aria-live="polite">{toasts.map((t) => <div key={t.id} className={t.tone}>{t.text}</div>)}</div>
    </div>
  );
}
export default function App({ initialRoute, screen, space }) { return <StoreProvider space={space} initialRoute={initialRoute ?? (screen ? { screen } : undefined)}><Shell /></StoreProvider>; }
