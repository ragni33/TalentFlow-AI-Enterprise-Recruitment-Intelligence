/** Inclusive language check. A word list with suggested alternatives, English and German. Real string matching, not a model. */
const RULES = [
  ['rockstar', 'specialist', 'Can put off people who do not see themselves in it.'],
  ['ninja', 'expert', 'Slang that says little about the work.'],
  ['guru', 'expert', 'Vague and culturally loaded.'],
  ['young team', 'team', 'Can read as an age preference.'],
  ['young and dynamic', 'motivated', 'Can read as an age preference.'],
  ['digital native', 'confident with digital tools', 'Can read as an age preference.'],
  ['recent graduate', 'early-career candidate', 'Can exclude people who change careers later.'],
  ['native speaker', 'fluent speaker', 'Origin is not the requirement. Fluency is.'],
  ['manpower', 'staffing', 'Gendered term.'],
  ['chairman', 'chair', 'Gendered term.'],
  ['salesman', 'sales representative', 'Gendered term.'],
  ['aggressive', 'ambitious', 'Tends to narrow who applies.'],
  ['dominate', 'lead', 'Tends to narrow who applies.'],
  ['he will', 'you will', 'Speak to every reader.'],
  ['work hard, play hard', 'a supportive team with clear goals', 'Can signal long hours.'],
  ['able-bodied', 'able to carry out the tasks listed', 'Describe the task instead.'],
  ['muttersprachler', 'Person mit verhandlungssicheren Kenntnissen', 'Herkunft ist keine Anforderung, Sprachniveau schon.'],
  ['junges team', 'Team', 'Kann als Altersvorgabe gelesen werden.'],
  ['junges und dynamisches team', 'engagiertes Team', 'Kann als Altersvorgabe gelesen werden.'],
  ['durchsetzungsstark', 'überzeugend in der Zusammenarbeit', 'Kann den Bewerberkreis verengen.'],
  ['belastbar', 'gut organisiert bei wechselnden Prioritäten', 'Beschreibt besser die Aufgabe.'],
].sort((a, b) => b[0].length - a[0].length);

export function checkLanguage(text) {
  const found = [];
  const taken = [];
  for (const [term, suggestion, why] of RULES) {
    const re = new RegExp(`(?<!\\p{L})${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'giu');
    for (const m of text.matchAll(re)) {
      if (taken.some(([a, b]) => m.index < b && m.index + m[0].length > a)) continue;
      taken.push([m.index, m.index + m[0].length]);
      found.push({ term: m[0], index: m.index, suggestion, why });
    }
  }
  return found.sort((a, b) => a.index - b.index);
}
export const applySuggestion = (text, f) => text.slice(0, f.index) + (/^\p{Lu}/u.test(f.term) ? f.suggestion[0].toUpperCase() + f.suggestion.slice(1) : f.suggestion) + text.slice(f.index + f.term.length);
