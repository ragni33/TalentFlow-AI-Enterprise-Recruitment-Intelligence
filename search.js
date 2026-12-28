const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
export const textMatch = (q, ...fields) => { const words = norm(q).split(/\s+/).filter(Boolean); const hay = norm(fields.flat(3).join(' ')); return words.every((w) => hay.includes(w)); };

export function filterJobs(jobs, f = {}) {
  return jobs.filter((j) =>
    (!f.q || textMatch(f.q, j.title, j.id, j.departmentName, j.managerName, j.skillLabels ?? [])) &&
    (!f.status || f.status === 'all' || j.status === f.status) &&
    (!f.department || j.department === f.department) &&
    (!f.office || j.office === f.office) &&
    (!f.remote || j.remote === f.remote));
}
export function sortBy(list, key, dir = 'asc') {
  const m = dir === 'desc' ? -1 : 1;
  return [...list].sort((a, b) => { const x = a[key], y = b[key]; return m * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en')); });
}
/** skillMode 'all' needs every chosen skill, 'any' needs one. */
export function filterCandidates(cands, f = {}) {
  return cands.filter((c) =>
    (!f.q || textMatch(f.q, c.searchName ?? c.name, c.headline, c.city, c.skillLabels ?? [])) &&
    (!f.department || c.department === f.department) &&
    (!f.stage || c.stage === f.stage) &&
    (!f.language || c.lang === f.language) &&
    (!(f.minYears > 0) || c.years >= f.minYears) &&
    (!f.skills?.length || (f.skillMode === 'any' ? f.skills.some((s) => c.skills.includes(s)) : f.skills.every((s) => c.skills.includes(s)))));
}
