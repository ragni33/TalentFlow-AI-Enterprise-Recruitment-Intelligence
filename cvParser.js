/**
 * SIMULATED CV EXTRACTION. A rule-based parser for the synthetic CV layout used in this demo
 * (English and German section titles). Every field keeps the line it came from.
 * Birth dates, nationality, family status and photos are deliberately not extracted.
 */
import { extractConcepts } from './semantic.js';

const SECTIONS = {
  profile: ['profile', 'profil'],
  experience: ['experience', 'berufserfahrung'],
  education: ['education', 'ausbildung'],
  skills: ['skills', 'kenntnisse'],
  certifications: ['certifications', 'zertifikate'],
  projects: ['projects', 'projekte'],
  languages: ['languages', 'sprachen'],
};
const sectionOf = (line) => Object.keys(SECTIONS).find((k) => SECTIONS[k].includes(line.trim().toLowerCase()));

function parsePeriod(text) {
  const years = [...text.matchAll(/(?:(\d{2})\/)?((?:19|20)\d{2})/g)].map((m) => ({ month: m[1] ? +m[1] : 1, year: +m[2] }));
  const current = /present|heute/i.test(text);
  return { from: years[0] ?? null, to: current ? null : years[1] ?? null, current };
}

export function parseCv(text) {
  const lines = text.split('\n');
  const out = { summary: null, experience: [], education: [], skills: [], certifications: [], projects: [], languages: [], warnings: [], skipped: [] };
  let section = null;
  lines.forEach((raw, i) => {
    const line = raw.trim();
    const ref = i + 1;
    if (!line) return;
    if (/geburtsdatum|date of birth|nationalit|familienstand|marital status|\[(photo|foto)/i.test(line)) { out.skipped.push({ line: ref, why: 'Personal detail that is not job-related' }); return; }
    const s = sectionOf(line);
    if (s) { section = s; return; }
    if (section === 'profile') out.summary = { value: line, line: ref };
    if (section === 'experience') {
      if (line.startsWith('- ')) out.experience.at(-1)?.points.push({ value: line.slice(2), line: ref });
      else {
        const [title, company, period] = line.split('|').map((x) => x.trim());
        if (!period) out.warnings.push({ line: ref, message: 'Dates missing or unclear. Please check with the candidate.' });
        out.experience.push({ title, company: company ?? '', period: period ?? '', ...parsePeriod(period ?? ''), line: ref, points: [] });
      }
    }
    if (section === 'education') { const [degree, school, period] = line.split('|').map((x) => x.trim()); out.education.push({ degree, school: school ?? '', period: period ?? '', line: ref }); }
    if (section === 'skills') for (const c of extractConcepts(line)) out.skills.push({ id: c.id, term: c.term, line: ref });
    if (section === 'certifications') out.certifications.push({ value: line.replace(/^- /, ''), line: ref });
    if (section === 'projects') out.projects.push({ value: line.replace(/^- /, ''), line: ref });
    if (section === 'languages') out.languages.push({ value: line, line: ref });
  });
  if (!out.experience.length) out.warnings.push({ line: null, message: 'No work experience section found.' });
  return out;
}

/** Years covered by an experience entry, rounded to half years. */
export function yearsOf(e, nowYear = 2027, nowMonth = 1) {
  if (!e.from) return 0;
  const end = e.current ? { year: nowYear, month: nowMonth } : e.to ?? e.from;
  return Math.max(0, Math.round(((end.year - e.from.year) + (end.month - e.from.month) / 12) * 2) / 2);
}
export const totalYears = (parsed) => parsed.experience.reduce((t, e) => t + yearsOf(e), 0);
