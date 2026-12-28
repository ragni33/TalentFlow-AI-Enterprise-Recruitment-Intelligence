import { describe, expect, it } from 'vitest';
import { maskEmail, maskPhone, maskText, viewCandidate } from '../src/logic/masking.js';
import { checkLanguage, applySuggestion } from '../src/ai/inclusive.js';

describe('sensitive data masking', () => {
  it('hides contact and personal details in English and German', () => {
    const { text, found } = maskText('a.b@example.com | +49 170 5550101 | Berlin\nGeburtsdatum: 14.03.1988 | Familienstand: verheiratet\nNationality: any | Gender: any\n[Photo removed]');
    for (const s of ['example.com', '5550101', '1988', 'verheiratet', 'Photo removed']) expect(text).not.toContain(s);
    expect(text).toContain('Berlin'); expect(found).toMatchObject({ email: 1, phone: 1, 'birth date': 1, 'family status': 1, nationality: 1, gender: 1 });
  });
  it('hides every part of a name, but not words that contain it', () => { const { text } = maskText('Till Wolf led the team. Mr Wolf stayed until spring.', { name: 'Till Wolf' }); expect(text).not.toMatch(/Wolf/); expect(text).toContain('until'); });
  it('leaves work dates alone', () => { expect(maskText('Engineer | Example | 01/2020 – 03/2024').text).toBe('Engineer | Example | 01/2020 – 03/2024'); });
  it('masks single fields', () => { expect(maskEmail('jane@example.com')).toBe('j•••@example.com'); expect(maskPhone('+49 170 5550101')).not.toContain('5550'); });
  it('replaces the name with a number', () => { const v = viewCandidate({ id: 'C-2001', name: 'Jane Doe', email: 'jane@example.com', phone: '+49 170 5550101' }, { hideNames: true, hideContact: true }); expect(v.displayName).toBe('Candidate 2001'); expect(`${v.initials}${v.displayEmail}`).not.toMatch(/J|jane/); });
});
describe('inclusive language', () => {
  it('finds and replaces flagged wording once', () => { const t = 'Rockstar wanted for our young and dynamic team'; const f = checkLanguage(t); expect(f.map((x) => x.term)).toEqual(['Rockstar', 'young and dynamic']); expect(applySuggestion(t, f[0])).toMatch(/^Specialist wanted/); });
  it('covers German and prefers the longest phrase', () => { expect(checkLanguage('Junges und dynamisches Team sucht Muttersprachler')).toHaveLength(2); });
});
