/** Demo clock: the prototype always opens on this date so that data, tests and screens agree. */
export const DEMO_NOW = Date.parse('2027-01-11T08:00:00Z'); // Mon 11 Jan 2027, 09:00 in Berlin
const loadedAt = Date.now();
export const now = () => DEMO_NOW + (Date.now() - loadedAt);
export const DAY = 86400000;

const fmtCache = new Map();
const dtf = (tz, opts, locale = 'en-GB') => {
  const k = locale + tz + JSON.stringify(opts);
  if (!fmtCache.has(k)) fmtCache.set(k, new Intl.DateTimeFormat(locale, { timeZone: tz, ...opts }));
  return fmtCache.get(k);
};

/** Wall-clock parts of an instant in a time zone. */
export function partsIn(ts, tz) {
  const p = Object.fromEntries(
    dtf(tz, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' })
      .formatToParts(new Date(ts)).map((x) => [x.type, x.value]),
  );
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, minutes: +p.hour * 60 + +p.minute, weekday };
}

/** Convert a wall-clock date and time in a zone to a UTC timestamp. Handles daylight saving time. */
export function zonedToUtc(date, time, tz) {
  const guess = Date.parse(`${date}T${time}:00Z`);
  const offset = (ts) => {
    const p = partsIn(ts, tz);
    return Date.parse(`${p.date}T${p.time}:00Z`) - Math.floor(ts / 60000) * 60000;
  };
  const first = guess - offset(guess);
  return guess - offset(first);
}

export const fmtDate = (ts, tz = 'Europe/Berlin') => dtf(tz, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ts));
export const fmtDay = (ts, tz = 'Europe/Berlin') => dtf(tz, { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(ts));
export const fmtTime = (ts, tz = 'Europe/Berlin') => dtf(tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ts));
export const fmtStamp = (ts, tz = 'Europe/Berlin') => `${fmtDate(ts, tz)}, ${fmtTime(ts, tz)}`;
export const daysBetween = (a, b) => Math.max(0, Math.floor((b - a) / DAY));
export const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
/** Monday 00:00 (UTC date) of the week holding ts, as YYYY-MM-DD list of five working days. */
export function workWeek(ts, tz = 'Europe/Berlin') {
  const p = partsIn(ts, tz);
  const base = Date.parse(`${p.date}T12:00:00Z`) - ((p.weekday + 6) % 7) * DAY;
  return [0, 1, 2, 3, 4].map((i) => new Date(base + i * DAY).toISOString().slice(0, 10));
}
