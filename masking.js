/** Masking of personal and sensitive details before text is shown or handed to the matching step. */
const PATTERNS = [
  { type: 'email', re: /[\w.+-]+@[\w-]+\.[\w.]+/g },
  { type: 'phone', re: /\+\d[\d\s()-]{7,}\d/g },
  { type: 'birth date', re: /(date of birth|geburtsdatum|born)\s*:?\s*[^|\n]*[^|\s]/gi },
  { type: 'nationality', re: /(nationality|nationalität|staatsangehörigkeit)\s*:\s*[^|\n]*[^|\s]/gi },
  { type: 'family status', re: /(marital status|familienstand)\s*:\s*[^|\n]*[^|\s]/gi },
  { type: 'gender', re: /(gender|geschlecht)\s*:\s*[^|\n]*[^|\s]/gi },
  { type: 'photo', re: /\[(photo|foto)[^\]]*\]/gi },
];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function maskText(text, { name } = {}) {
  let out = text;
  const found = {};
  const hit = (type) => { found[type] = (found[type] || 0) + 1; return `[${type} hidden]`; };
  for (const { type, re } of PATTERNS) out = out.replace(re, () => hit(type));
  if (name) {
    const parts = [name, ...name.split(/\s+/).filter((p) => p.length > 2)];
    for (const p of parts) out = out.replace(new RegExp(`(?<!\\p{L})${escape(p)}(?!\\p{L})`, 'giu'), () => hit('name'));
  }
  return { text: out, found };
}

export const maskName = (candidate) => `Candidate ${candidate.id.replace(/\D/g, '')}`;
export const maskEmail = (e) => e.replace(/^(.).*(@.*)$/, '$1•••$2');
export const maskPhone = (p) => p.replace(/\d(?=.*\d{2})/g, (d, i) => (i < 3 ? d : '•'));

/** What a viewer sees, given the masking settings. */
export function viewCandidate(c, { hideNames, hideContact }) {
  return {
    ...c,
    displayName: hideNames ? maskName(c) : c.name,
    initials: hideNames ? '··' : c.name.split(/\s+/).map((x) => x[0]).slice(0, 2).join(''),
    displayEmail: hideContact || hideNames ? maskEmail(hideNames ? 'x@example.com' : c.email) : c.email,
    displayPhone: hideContact || hideNames ? maskPhone(c.phone) : c.phone,
  };
}
