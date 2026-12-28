/** Local persistence with a safe fallback when browser storage is blocked. `space` keeps separate demos apart. */
const key = (space) => `talentflow-ai/${space}`;
export const VERSION = 5;
const memory = {};
export function load(space = 'main') {
  let s = memory[space];
  try { const raw = localStorage.getItem(key(space)); if (raw) s = JSON.parse(raw); } catch { /* storage blocked or damaged: use memory */ }
  return s?.version === VERSION ? s : null;
}
export function save(state, space = 'main') { memory[space] = state; try { localStorage.setItem(key(space), JSON.stringify(state)); return true; } catch { return false; } }
export function clear(space = 'main') { delete memory[space]; try { localStorage.removeItem(key(space)); } catch { /* storage blocked */ } }
