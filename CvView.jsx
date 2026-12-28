import React, { useEffect, useRef } from 'react';
import { useStore } from '../state/store.jsx';
import { maskText } from '../logic/masking.js';
const HEAD = /^(Profile|Profil|Experience|Berufserfahrung|Education|Ausbildung|Skills|Kenntnisse|Certifications|Zertifikate|Projects|Projekte|Languages|Sprachen)$/;
/** CV with line numbers, so that every extracted field and match can point to its source. */
export default function CvView({ person, lines = [], scroll }) {
  const { state } = useStore(); const m = state.settings.masking; const box = useRef(null);
  const text = person.cvText.split('\n').map((l, i) => { if (i === 0) return m.hideNames ? person.displayName : l; let t = l; if (m.hideSensitive || m.hideContact) t = maskText(t, {}).text; return m.hideNames ? maskText(t, { name: person.name }).text : t; });
  useEffect(() => { if (!scroll || !lines.length) return; const el = box.current?.querySelector(`[data-l="${lines[0]}"]`); if (el && box.current.scrollHeight > box.current.clientHeight) box.current.scrollTop = el.offsetTop - box.current.offsetTop - 90; }, [lines.join(), scroll]);
  return <div className="cv" ref={box} lang={person.lang} style={scroll ? { maxHeight: scroll, overflow: 'auto', position: 'relative' } : undefined} tabIndex={scroll ? 0 : undefined} aria-label="CV text with line numbers">{text.map((l, i) => <div key={i} data-l={i + 1} className={lines.includes(i + 1) ? 'on' : ''}><span>{l ? i + 1 : ''}</span><span className={HEAD.test(l) || i === 0 ? 'h' : ''}>{l}</span></div>)}</div>;
}
