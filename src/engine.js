// Zmanim engine: one function, computeDay(), turns a date + place + profile into a list of zmanim.
// Everything runs on the device; no network needed.
import * as KZ from 'kosher-zmanim';
import { DateTime } from 'luxon';
import { PROFILES, OVERRIDES } from './profiles.js';

const MIN = 60000;
const ms = (d) => (d ? d.toMillis() : null);

// kind: 'start' = a time from which something is allowed (rounded UP),
//       'end'   = a deadline (rounded DOWN), 'info' = neutral (nearest minute).
export const ZMANIM = [
  { id: 'alos', kind: 'start' },
  { id: 'misheyakir', kind: 'start' },
  { id: 'netz', kind: 'start' },
  { id: 'sofShema', kind: 'end' },
  { id: 'sofTefila', kind: 'end' },
  { id: 'chatzot', kind: 'info' },
  { id: 'minchaGedola', kind: 'start' },
  { id: 'minchaKetana', kind: 'start' },
  { id: 'plag', kind: 'start' },
  { id: 'candles', kind: 'end' },      // only on erev Shabbat / Yom Tov
  { id: 'shkia', kind: 'end' },
  { id: 'tzeit', kind: 'start' },
  { id: 'havdala', kind: 'start' },    // only on Shabbat / Yom Tov
  { id: 'chatzotLaila', kind: 'info' },
];

export function makeLocation({ lat, lng, elevation = 0, tz, name = '' }) {
  return { lat, lng, elevation, tz, name };
}

// Resolve the effective method set: profile + user overrides.
export function resolveProfile(profileId, overrides = {}) {
  const p = structuredClone(PROFILES[profileId] || PROFILES.chabad);
  if (overrides.candleMinutes) p.candleMinutes = overrides.candleMinutes;
  if (overrides.havdala) {
    const o = OVERRIDES.havdala.find((x) => x.id === overrides.havdala);
    if (o) p.havdala = o.m;
  }
  if (overrides.misheyakir) {
    const o = OVERRIDES.misheyakir.find((x) => x.id === overrides.misheyakir);
    if (o) p.misheyakir = o.m;
  }
  return p;
}

function calFor(loc, isoDate) {
  const c = new KZ.ComplexZmanimCalendar(new KZ.GeoLocation(loc.name || 'loc', loc.lat, loc.lng, loc.elevation || 0, loc.tz));
  c.setDate(DateTime.fromISO(isoDate, { zone: loc.tz }));
  c.setUseElevation(false); // Chabad and most luachot compute at sea level
  return c;
}

// Solar midnight (lowest point of the sun) between the evening of isoDate-1 and the morning of isoDate.
function chatzotLailaBefore(loc, isoDate) {
  const prev = DateTime.fromISO(isoDate, { zone: loc.tz }).minus({ days: 1 }).toISODate();
  const c = calFor(loc, prev);
  const t = c.getSolarMidnight ? ms(c.getSolarMidnight()) : null;
  return t;
}

// One method → a time. dir: 'am' (before sunrise) or 'pm' (after sunset).
function methodTime(c, m, dir, sunrise, sunset, graMinute) {
  if (m.deg != null) {
    return ms(dir === 'am' ? c.getSunriseOffsetByDegrees(90 + m.deg) : c.getSunsetOffsetByDegrees(90 + m.deg));
  }
  if (m.zmaniyot != null) {
    if (sunrise == null || sunset == null) return null;
    return dir === 'am' ? sunrise - m.zmaniyot * graMinute : sunset + m.zmaniyot * graMinute;
  }
  if (m.fixed != null) {
    if (sunrise == null || sunset == null) return null;
    return dir === 'am' ? sunrise - m.fixed * MIN : sunset + m.fixed * MIN;
  }
  return null;
}

/**
 * computeDay(isoDate, loc, profileId, overrides, flags)
 * flags: { erevShabbatOrYT: bool, motzeiShabbatOrYT: bool }
 * returns { date, profile, zmanim: { id: { t, kind, highLat, approx } }, polar: 'day'|'night'|null }
 */
export function computeDay(isoDate, loc, profileId = 'chabad', overrides = {}, flags = {}) {
  const p = resolveProfile(profileId, overrides);
  const c = calFor(loc, isoDate);
  const sunrise = ms(c.getSeaLevelSunrise());
  const sunset = ms(c.getSeaLevelSunset());
  const out = {};
  const put = (id, t, extra = {}) => {
    const z = ZMANIM.find((x) => x.id === id);
    out[id] = { t, kind: z.kind, ...extra };
  };

  // Polar day / night: no sunrise or sunset at all.
  if (sunrise == null || sunset == null) {
    return { date: isoDate, profile: profileId, zmanim: out, polar: polarKind(c, loc, isoDate) };
  }
  const graMinute = (sunset - sunrise) / 720;

  // Day boundaries for shaos zmaniyos
  let dayStart, dayEnd;
  if (p.day === 'baalHatanya') { dayStart = ms(c.getSunriseBaalHatanya()); dayEnd = ms(c.getSunsetBaalHatanya()); }
  else { dayStart = sunrise; dayEnd = sunset; }
  const shaah = (dayEnd - dayStart) / 12;
  const hrs = (h) => dayStart + h * shaah;

  // MGA day (for shema/tefila when the profile says so)
  let mgaStart = null, mgaEnd = null;
  if (p.mgaEdge) {
    mgaStart = methodTime(c, p.mgaEdge, 'am', sunrise, sunset, graMinute);
    mgaEnd = methodTime(c, p.mgaEdge, 'pm', sunrise, sunset, graMinute);
  }
  const mgaHrs = (h) => (mgaStart != null && mgaEnd != null ? mgaStart + h * (mgaEnd - mgaStart) / 12 : null);

  // Morning times, with high-latitude fallback
  const lowPoint = chatzotLailaBefore(loc, isoDate);
  for (const id of ['alos', 'misheyakir']) {
    let t = methodTime(c, p[id], 'am', sunrise, sunset, graMinute);
    let highLat = false;
    if (t == null && p.highLat === 'chatzotLaila') { t = lowPoint; highLat = true; }
    put(id, t, { highLat });
  }
  put('netz', sunrise);

  const shemaT = p.shema === 'mga' || p.day === 'mga' ? mgaHrs(3) : hrs(3);
  const tefilaT = p.day === 'mga' ? mgaHrs(4) : hrs(4);
  put('sofShema', shemaT, { highLat: shemaT == null });
  put('sofTefila', tefilaT, { highLat: tefilaT == null });
  // When MGA edges don't exist (white nights) fall back to the day-based time and flag it.
  if (shemaT == null) out.sofShema.t = hrs(3);
  if (tefilaT == null) out.sofTefila.t = hrs(4);

  const chatzot = (dayStart + dayEnd) / 2;
  put('chatzot', chatzot);
  let mg = hrs(6.5);
  if (p.minchaGedolaMin30) mg = Math.max(mg, chatzot + 30 * MIN);
  put('minchaGedola', mg);
  put('minchaKetana', hrs(9.5));
  put('plag', hrs(10.75));

  put('shkia', sunset);
  if (flags.erevShabbatOrYT) put('candles', sunset - p.candleMinutes * MIN);

  for (const id of ['tzeit', 'havdala']) {
    if (id === 'havdala' && !flags.motzeiShabbatOrYT) continue;
    let t = methodTime(c, p[id], 'pm', sunrise, sunset, graMinute);
    let highLat = false;
    if (t == null && p.highLat === 'chatzotLaila') {
      const nextDay = DateTime.fromISO(isoDate, { zone: loc.tz }).plus({ days: 1 }).toISODate();
      t = chatzotLailaBefore(loc, nextDay); highLat = true;
    }
    put(id, t, { highLat });
  }
  const nextIso = DateTime.fromISO(isoDate, { zone: loc.tz }).plus({ days: 1 }).toISODate();
  put('chatzotLaila', chatzotLailaBefore(loc, nextIso));

  return { date: isoDate, profile: profileId, status: p.status, zmanim: out, polar: null };
}

function polarKind(c, loc, isoDate) {
  // No sunrise/sunset: polar day in local summer, polar night in local winter.
  const month = DateTime.fromISO(isoDate).month;
  const summer = month >= 4 && month <= 9;
  return (loc.lat > 0) === summer ? 'day' : 'night';
}

// Display rounding: start times up, deadlines down, neutral to nearest.
export function roundForDisplay(t, kind) {
  if (t == null) return null;
  if (kind === 'start') return Math.ceil(t / MIN) * MIN;
  if (kind === 'end') return Math.floor(t / MIN) * MIN;
  return Math.round(t / MIN) * MIN;
}

export function fmt(t, tz) {
  return t == null ? '—' : DateTime.fromMillis(t, { zone: tz }).toFormat('HH:mm');
}
