/**
 * SIMULATED AI. Deterministic stand-in for an embedding model.
 * Text is mapped to ontology concepts through labels and aliases in English and German, then compared
 * through the hand-written similarity links in data/skills.js. No model is called.
 */
import { SKILLS, SKILL_BY_ID } from '../data/skills.js';

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LEXICON = SKILLS.flatMap((s) =>
  [...new Set([s.label, s.de, ...s.aliases].map((t) => t.toLowerCase()))].map((term) => ({
    id: s.id,
    term,
    // Single letters (the language R) match only as a capital, stand-alone token.
    re: term.length === 1 ? new RegExp(`(?<![\\p{L}\\p{N}&])${term.toUpperCase()}(?![\\p{L}\\p{N}&])`, 'u') : new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}(?![\\p{L}\\p{N}])`, 'iu'),
  })),
).sort((a, b) => b.term.length - a.term.length);

const cache = new Map();
/** Concepts mentioned in a piece of text: [{ id, term }], one entry per concept. */
export function extractConcepts(text) {
  if (cache.has(text)) return cache.get(text);
  const seen = new Map();
  for (const { id, term, re } of LEXICON) if (!seen.has(id) && re.test(text)) seen.set(id, { id, term });
  const out = [...seen.values()];
  if (cache.size > 6000) cache.clear();
  cache.set(text, out);
  return out;
}

/** Similarity between two concepts, 0..1. Symmetric: the stronger of the two directions. */
export function similarity(a, b) {
  if (a === b) return 1;
  return Math.max(SKILL_BY_ID[a]?.related[b] ?? 0, SKILL_BY_ID[b]?.related[a] ?? 0);
}

/**
 * Simulated semantic search over profiles.
 * Each query concept is matched to the closest profile concept. Results explain every match.
 */
export function semanticSearch(query, profiles, { minSimilarity = 0.55 } = {}) {
  const wanted = extractConcepts(query);
  if (!wanted.length) return { wanted, results: [] };
  const results = profiles.map((p) => {
    const hits = wanted.map((w) => {
      let best = { via: null, sim: 0 };
      for (const id of p.skills) { const sim = similarity(w.id, id); if (sim > best.sim) best = { via: id, sim }; }
      return { want: w.id, ...best };
    }).filter((h) => h.sim >= minSimilarity);
    return { profile: p, hits, coverage: hits.length, relevance: hits.reduce((t, h) => t + h.sim, 0) / wanted.length };
  }).filter((r) => r.hits.length);
  results.sort((a, b) => b.relevance - a.relevance || a.profile.id.localeCompare(b.profile.id));
  return { wanted, results };
}
