// Prototype UI. All calculations come from engine.js / calendar.js; this file only shows them.
import tzlookup from 'tz-lookup';
import { DateTime } from 'luxon';
import { computeDay, roundForDisplay, fmt } from './engine.js';
import { PROFILES, OVERRIDES } from './profiles.js';
import { getDay, getShabbat } from './calendar.js';
import { UI, ZMAN_NAMES, ZMAN_EXPLAIN, DOW_LONG, plural } from './i18n.js';
import { CITIES } from './cities.js';
import { icon } from './icons.js';
import { FAQ, FAQ_CATS } from './faq.js';

const KEY = 'zmanim-proto-v1';
const ALL_IDS = ['alos', 'misheyakir', 'netz', 'sofShema', 'sofTefila', 'chatzot', 'minchaGedola', 'minchaKetana', 'plag', 'candles', 'candlesAfter', 'shkia', 'tzeit', 'havdala', 'chatzotLaila'];
const DEFAULTS = {
  lang: 'ru', theme: 'classic', city: 0, custom: null, profile: 'chabad', overrides: {},
  visible: ['misheyakir', 'netz', 'sofShema', 'sofTefila', 'chatzot', 'minchaGedola', 'plag', 'candles', 'candlesAfter', 'shkia', 'tzeit', 'havdala'],
  reminders: { sofShema: 15, sofTefila: 15, candles: 15 },
};
let S = load();
let view = 'now', prevView = 'now', dayOffset = 0, openRow = null;
const fired = new Set();

function load() { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t = () => UI[S.lang];
const nm = (id) => ZMAN_NAMES[id]?.[S.lang] || id;

function loc() {
  if (S.custom) return { ...S.custom, tz: tzlookup(S.custom.lat, S.custom.lng), name: S.custom.name || `${S.custom.lat.toFixed(2)}, ${S.custom.lng.toFixed(2)}` };
  const c = CITIES[S.city] || CITIES[0];
  return { lat: c[2], lng: c[3], tz: tzlookup(c[2], c[3]), name: S.lang === 'he' ? c[1] : c[0] };
}
const settings = () => ({ profile: S.profile, overrides: S.overrides, lang: S.lang });
const nowIn = (L) => DateTime.now().setZone(L.tz);
const show = (z, id) => fmt(roundForDisplay(z?.t, z?.kind), loc().tz);

function dur(ms) {
  const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60), r = m % 60;
  return h ? `${h} ${t().h} ${r} ${t().m}` : `${r} ${t().m}`;
}

// What period are we in now?
const PERIODS = {
  ru: { night: 'Ночь', alos: 'Рассвет — для тфилин ещё рано', misheyakir: 'Можно надевать талит и тфилин', netz: 'Время утреннего Шма и Шахарит', sofShema: 'Время Шахарит', sofTefila: 'Шахарит — ещё можно до полудня', chatzot: 'Полдень — для Минхи ещё рано', minchaGedola: 'Время Минхи', shkia: 'Сумерки (бейн а-шмашот)', tzeit: 'Время Маарива и вечернего Шма', chatzotLaila: 'Ночь, после полуночи', shabbat: 'Шаббат шалом', yomtov: 'Праздник' },
  he: { night: 'לילה', alos: 'עלות השחר – מוקדם לתפילין', misheyakir: 'אפשר להניח טלית ותפילין', netz: 'זמן ק״ש ותפילת שחרית', sofShema: 'זמן תפילת שחרית', sofTefila: 'שחרית – אפשר עד חצות', chatzot: 'חצות – מוקדם למנחה', minchaGedola: 'זמן מנחה', shkia: 'בין השמשות', tzeit: 'זמן ערבית וק״ש של ערבית', chatzotLaila: 'לילה, אחרי חצות', shabbat: 'שבת שלום', yomtov: 'חג שמח' },
};
const ORDER = ['alos', 'misheyakir', 'netz', 'sofShema', 'sofTefila', 'chatzot', 'minchaGedola', 'shkia', 'tzeit', 'chatzotLaila'];

function timeline(L, iso) {
  // Today's and tomorrow's zmanim as one sorted list of events.
  const out = [];
  for (const d of [iso, DateTime.fromISO(iso).plus({ days: 1 }).toISODate()]) {
    const day = getDay(d, L, settings());
    for (const [id, z] of Object.entries(day.zmanim)) if (z?.t != null) out.push({ id, t: roundForDisplay(z.t, z.kind), z, day });
    for (const f of day.fasts) {
      if (f.start != null) out.push({ id: 'fastStart', t: f.start, label: f.name, day });
      if (f.end != null) out.push({ id: 'fastEnd', t: roundForDisplay(f.end, 'start'), label: f.name, day });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

function welcome() {
  if (S.welcomeDone) return '';
  const T = t();
  return `<section class="card welcome"><h2>${esc(T.wTitle)}</h2>
  <ol>
    <li><b>${esc(T.w1)}</b><p>${esc(T.w1a)}</p><p>${esc(T.w1i)}</p></li>
    <li><b>${esc(T.w2)}</b><p>${esc(T.w2a)}</p><button class="wide" data-act="rem">${esc(T.setReminders)}</button></li>
  </ol>
  <p class="note">${esc(T.notifNote)}</p>
  <button class="wide solid" data-act="welcomeok">${esc(T.understood)}</button></section>`;
}

function renderNow() {
  const L = loc(), now = nowIn(L), iso = now.toISODate(), day = getDay(iso, L, settings());
  if (day.polar) return headerCard(day, L) + `<div class="card warn">${esc(day.polar === 'day' ? t().polarDay : t().polarNight)}</div>`;
  const ms = now.toMillis();
  let period = 'night';
  for (const id of ORDER) if (day.zmanim[id]?.t != null && ms >= day.zmanim[id].t) period = id;
  const isSat = day.dow === 6;
  const inShabbat = (isSat && !(day.zmanim.havdala && ms >= day.zmanim.havdala.t)) || (day.dow === 5 && day.zmanim.candles && ms >= day.zmanim.candles.t);
  const title = inShabbat ? PERIODS[S.lang].shabbat : PERIODS[S.lang][period];
  const SKY = { night: 'night', chatzotLaila: 'night', alos: 'dawn', misheyakir: 'dawn', netz: 'morning', sofShema: 'morning', sofTefila: 'morning', chatzot: 'day', minchaGedola: 'day', shkia: 'dusk', tzeit: 'night' };
  let sky = inShabbat ? 'shabbat' : SKY[period] || 'day';
  if (!inShabbat && period === 'minchaGedola' && day.zmanim.plag && ms >= day.zmanim.plag.t) sky = 'evening';
  const tl = timeline(L, iso).filter((e) => e.t > ms && (S.visible.includes(e.id) || e.id.startsWith('fast')));
  const next = tl[0];
  const nextName = (e) => (e.label ? `${nm(e.id)}: ${e.label}` : nm(e.id));
  const soon = next && next.t - ms <= 15 * 60000;

  return headerCard(day, L) + welcome() + `
  <section class="nowline">
    <div><p class="lbl2">${esc(t().now)}</p><p class="tnow">${fmt(ms, L.tz)}</p></div>
    <p class="period">${esc(title)}</p>
  </section>
  ${nowGuide(day, ms, L, period, inShabbat)}
  ${dayBar(day, ms, L)}
  ${next ? `<section class="hero sky-${sky}">${skyArt(sky)}
    <p class="lbl">${esc(t().next)}${soon ? ` · <b class="soon">${esc(t().soon)}</b>` : ''}</p>
    <h2 class="nm">${icon(next.id)}${esc(nextName(next))}</h2>
    <p class="kind">${esc(isEnd(next) ? t().deadline : t().startsAt)}</p>
    <div class="nxrow"><span class="tnext">${fmt(next.t, L.tz)}</span><span class="cd">${esc(t().in)}<br><b>${esc(dur(next.t - ms))}</b></span></div>
  </section>` : ''}
  <ul class="list">${tl.slice(1, 6).map((e) => `<li><span class="nm">${icon(e.id)}${esc(nextName(e))}</span><b>${fmt(e.t, L.tz)}</b></li>`).join('')}</ul>
  ${eventsBlock(day)}`;
}

// "What is it time for now": one line of guidance for the current period (draft wording, to be reviewed by a rabbi).
const GUIDE = {
  he: {
    night: [['השלמת ערבית וק״ש של ערבית', 'עד עלות השחר {alosNext}'], ['ק״ש שעל המיטה']],
    alos: [['ברכות השחר ולימוד לקראת התפילה'], ['טלית ותפילין מ-{misheyakir}', 'tf'], ['טלית מ-{misheyakir}', 'holy']],
    misheyakir: [['טלית ותפילין, ק״ש', 'tf'], ['טלית, ק״ש', 'holy'], ['במובחר שמונה עשרה עם הנץ {netz}']],
    netz: [['ק״ש ותפילת שחרית'], ['ק״ש עד {sofShema}']],
    sofShema: [['תפילת שחרית עד {sofTefila}'], ['ק״ש עם ברכותיה עדיין אפשר']],
    sofTefila: [['השלמת שחרית עד חצות {chatzot}'], ['תפילין אפשר כל היום', 'tf']],
    chatzot: [['מוקדם למנחה'], ['מנחה מ-{minchaGedola}']],
    minchaGedola: [['זמן תפילת מנחה'], ['עד השקיעה {shkia}']],
    plag: [['מנחה עד השקיעה {shkia}'], ['בשעת הצורך ערבית מוקדמת']],
    plagFri: [['הדלקת נרות שבת עד {candles}'], ['מנחה']],
    shkia: [['בין השמשות'], ['מי שלא התפלל מנחה – מיד'], ['ערבית מ-{tzeit}']],
    tzeit: [['ערבית וק״ש של ערבית'], ['ק״ש שעל המיטה, רצוי עד חצות {chatzotLaila}']],
    shabbatEve: [['שבת קודש: קבלת שבת, ערבית, קידוש']],
    motzei: [['הבדלה'], ['מלאכה מותרת אחרי "ברוך המבדיל" או הבדלה']],
    friCandles: 'נרות שבת: {candles}', omer: 'ספירת העומר: {omer}', fast: '{fast} עד {fastEnd}', label: 'מה עושים עכשיו', draft: 'טיוטה',
  },
  ru: {
    night: [['Восполнить Маарив и вечерний Шма', 'до рассвета {alosNext}'], ['Шма перед сном']],
    alos: [['Утренние благословения и учёба перед молитвой'], ['талит и тфилин с {misheyakir}', 'tf'], ['талит с {misheyakir}', 'holy']],
    misheyakir: [['Талит и тфилин, Шма', 'tf'], ['Талит, Шма', 'holy'], ['лучше всего Амида с восходом {netz}']],
    netz: [['Шма и Шахарит'], ['Шма до {sofShema}']],
    sofShema: [['Шахарит до {sofTefila}'], ['Шма с благословениями ещё можно']],
    sofTefila: [['Шахарит ещё можно до полудня {chatzot}'], ['тфилин можно весь день', 'tf']],
    chatzot: [['Для Минхи ещё рано'], ['Минха с {minchaGedola}']],
    minchaGedola: [['Время Минхи'], ['до заката {shkia}']],
    plag: [['Минха до заката {shkia}'], ['при необходимости ранний Маарив']],
    plagFri: [['Зажечь свечи Шаббата до {candles}'], ['Минха']],
    shkia: [['Сумерки'], ['кто не молился Минху — сразу'], ['Маарив с {tzeit}']],
    tzeit: [['Маарив и вечерний Шма'], ['Шма перед сном, лучше до {chatzotLaila}']],
    shabbatEve: [['Шаббат: встреча Шаббата, Маарив, кидуш']],
    motzei: [['Авдала'], ['работа разрешена после «Барух а-мавдиль» или авдалы']],
    friCandles: 'свечи Шаббата: {candles}', omer: 'Омер: {omer}', fast: '{fast} до {fastEnd}', label: 'Что делать сейчас', draft: 'черновик',
  },
};
function nowGuide(day, ms, L, period, inShabbat) {
  const G = GUIDE[S.lang], z = day.zmanim;
  const near = (n) => getDay(DateTime.fromISO(day.iso).plus({ days: n }).toISODate(), L, settings());
  const holy = inShabbat || day.holidays.length && day.candleMode !== 'beforeShkia' && (day.zmanim.havdala || day.candleMode === 'afterHavdala');
  const v = {};
  for (const [k, x] of Object.entries(z)) if (x?.t != null) v[k] = fmt(roundForDisplay(x.t, x.kind), L.tz);
  const tmr = near(1);
  v.alosNext = ms > (z.alos?.t ?? 0) && period !== 'night' ? fmt(roundForDisplay(tmr.zmanim.alos?.t, 'start'), L.tz) : v.alos;
  let key = period === 'chatzotLaila' ? 'night' : period;
  if (period === 'minchaGedola' && z.plag && ms >= z.plag.t) key = day.dow === 5 && z.candles && ms < z.candles.t ? 'plagFri' : 'plag';
  if (inShabbat && day.dow === 5) key = 'shabbatEve';
  if (day.motzei && z.havdala && ms >= z.havdala.t && (period === 'tzeit')) key = 'motzei';
  const parts = (G[key] || []).filter(([, tag]) => !tag || (tag === 'tf' ? !holy : tag === 'holy' ? holy : true))
    .map(([s]) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] || '')).filter((s) => !/\s$|-$/.test(s));
  if (key === 'night' && v.alosNext) parts[0] += ' ' + (G.night[0][1].replace('{alosNext}', v.alosNext));
  const extra = [];
  if (day.dow === 5 && !inShabbat && key !== 'plagFri' && z.candles) extra.push(G.friCandles.replace('{candles}', v.candles));
  if (key === 'tzeit' && tmr.omer) extra.push(G.omer.replace('{omer}', tmr.omer));
  for (const f of day.fasts) if (f.end && ms < f.end && (!f.start || ms >= f.start)) extra.push(G.fast.replace('{fast}', f.name).replace('{fastEnd}', fmt(roundForDisplay(f.end, 'start'), L.tz)));
  if (!parts.length) return '';
  const cat = { night: 'night', tzeit: 'night', shkia: 'shabbat', alos: 'morning', misheyakir: 'morning', netz: 'morning', sofShema: 'morning', sofTefila: 'prayer', chatzot: 'day', minchaGedola: 'day', plag: 'day', plagFri: 'shabbat', shabbatEve: 'shabbat', motzei: 'shabbat' }[key] || 'morning';
  return `<button class="guide" data-cat-go="${cat}"><span class="glbl">${esc(G.label)} <small>· ${esc(G.draft)}</small></span>
    <span class="gmain">${esc(parts[0])}</span>${parts.length > 1 || extra.length ? `<span class="gsub">${esc([...parts.slice(1), ...extra].join(' · '))}</span>` : ''}</button>`;
}

// Day/night bar: from sunrise to sunset (or sunset to sunrise at night) with a marker for "now".
function dayBar(day, ms, L) {
  const z = day.zmanim, rise = z.netz?.t, set = z.shkia?.t;
  if (rise == null || set == null) return '';
  const near = (n) => computeDay(DateTime.fromISO(day.iso).plus({ days: n }).toISODate(), L, S.profile, S.overrides).zmanim;
  let a, b, night = false;
  if (ms < rise) { a = near(-1).shkia?.t; b = rise; night = true; }
  else if (ms > set) { a = set; b = near(1).netz?.t; night = true; }
  else { a = rise; b = set; }
  if (a == null || b == null) return '';
  const p = Math.min(100, Math.max(0, ((ms - a) / (b - a)) * 100));
  const [i1, i2] = night ? ['shkia', 'netz'] : ['netz', 'shkia'];
  const t1 = fmt(roundForDisplay(a, night ? 'end' : 'start'), L.tz), t2 = fmt(roundForDisplay(b, night ? 'start' : 'end'), L.tz);
  return `<div class="daybar${night ? ' night' : ''}"><div class="track"><div class="fill" style="width:${p}%"></div>
    <span class="me" style="inset-inline-start:${p}%"></span></div>
    <div class="ends"><span>${icon(i1)}${t1}</span><span>${t2}${icon(i2)}</span></div></div>`;
}

// Large faint illustration behind the next-zman card, by time of day.
function skyArt(sky) {
  const sunY = { dawn: 92, morning: 52, day: 30, evening: 70, dusk: 98 }[sky];
  let art;
  if (sky === 'night') art = '<circle cx="250" cy="40" r="26"/><circle cx="262" cy="32" r="24" class="cut"/><circle cx="60" cy="30" r="2"/><circle cx="120" cy="60" r="1.6"/><circle cx="190" cy="22" r="1.8"/><circle cx="300" cy="90" r="1.5"/><circle cx="90" cy="110" r="1.4"/>';
  else if (sky === 'shabbat') art = '<path d="M296 40v34M320 40v34" stroke-width="7"/><path d="M296 32c-5-6-2-12 0-16 3 4 6 9 0 16zM320 32c-5-6-2-12 0-16 3 4 6 9 0 16z"/>';
  else art = `<circle cx="270" cy="${sunY}" r="34"/><path d="M0 128h340" stroke-width="2"/>`;
  return `<svg class="sky-art" viewBox="0 0 340 140" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">${art}</svg>`;
}

function isEnd(e) {
  if (e.id === 'fastEnd') return true;
  if (e.id === 'fastStart') return false;
  return e.z?.kind === 'end';
}

function headerCard(day, L) {
  const p = PROFILES[S.profile];
  return `<header class="top"><div><b>${esc(L.name)}</b><span>${esc(DOW_LONG[S.lang][day.dow])} · ${esc(day.hebDate)}</span></div>
  <button class="rembtn" data-act="rem">${esc(t().setReminders)}</button></header>
  <p class="prof">${esc(p.name[S.lang])}</p>${p.status === 'pending' ? `<div class="card warn">${esc(t().pending)}</div>` : ''}`;
}

function eventsBlock(day) {
  const items = [...day.holidays.filter((h) => !day.fasts.some((f) => f.name === h)), ...day.chabad];
  if (day.omer) items.push(`${t().omer}: ${day.omer} ${S.lang === 'ru' ? plural(day.omer, 'день', 'дня', 'дней') : t().day}`);
  for (const f of day.fasts) {
    const a = fmt(f.start, loc().tz) + (f.startHighLat ? '*' : ''), b = f.end ? fmt(roundForDisplay(f.end, 'start'), loc().tz) : null;
    items.push(S.lang === 'he' ? `${f.name}: ${f.beginsTonight ? 'מתחיל הערב ב-' + a : 'מ-' + a + ' עד ' + b}` : `${t().fast} — ${f.name}: ${f.beginsTonight ? 'начинается сегодня в ' + a : 'с ' + a + ' до ' + b}`);
  }
  return items.length ? `<div class="card ev">${items.map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : '';
}

function otherOpinions(id, iso, L) {
  if (!['alos', 'misheyakir', 'sofShema', 'sofTefila', 'tzeit', 'havdala', 'plag'].includes(id)) return '';
  const rows = Object.keys(PROFILES).filter((p) => p !== S.profile).map((p) => {
    const d = computeDay(iso, L, p, {}, { motzeiShabbatOrYT: true });
    const z = d.zmanim[id];
    return z ? `<span>${esc(PROFILES[p].name[S.lang])}: <b>${show(z)}</b></span>` : '';
  }).join('');
  return rows ? `<div class="ops">${rows}</div>` : '';
}

function renderToday() {
  const L = loc(), iso = nowIn(L).plus({ days: dayOffset }).toISODate(), day = getDay(iso, L, settings());
  const ids = ALL_IDS.filter((id) => S.visible.includes(id) && day.zmanim[id]);
  return headerCard(day, L) + `
  <nav class="daynav"><button data-act="prev" aria-label="prev">‹</button><span>${esc(DateTime.fromISO(iso).toFormat('dd.MM.yyyy'))}</span><button data-act="next" aria-label="next">›</button></nav>
  ${day.polar ? `<div class="card warn">${esc(day.polar === 'day' ? t().polarDay : t().polarNight)}</div>` : ''}
  ${eventsBlock(day)}
  <ul class="list rows">${ids.map((id) => {
    const z = day.zmanim[id], open = openRow === id;
    return `<li class="row${open ? ' open' : ''}" data-row="${id}"><div class="r1"><span class="nm">${icon(id)}${esc(nm(id))}${z.highLat ? ' *' : ''}</span><b>${show(z)}</b></div>
    ${open ? `<p class="ex">${esc(ZMAN_EXPLAIN[id === 'candlesAfter' ? 'candles' : id]?.[S.lang] || '')}</p>${z.highLat ? `<p class="ex warnt">* ${esc(t().highLat)}</p>` : ''}${otherOpinions(id, iso, L)}` : ''}</li>`;
  }).join('')}</ul>`;
}

function renderShabbat() {
  const L = loc(), { fri, sat } = getShabbat(nowIn(L).toISODate(), L, settings());
  const line = (id, z) => (z ? `<li><span class="nm">${icon(id)}${esc(nm(id))}</span><b>${show(z)}</b></li>` : '');
  const mev = sat.mevarchim;
  return `<section class="hero shab sky-shabbat">${skyArt('shabbat')}<p class="lbl">${esc(t().parsha)}</p><h2>${esc(sat.parsha || sat.holidays[0] || '')}</h2>
  <p class="sub"><span dir="ltr">${esc(DateTime.fromISO(fri.iso).toFormat('dd.MM'))}–${esc(DateTime.fromISO(sat.iso).toFormat('dd.MM'))}</span> · ${esc(sat.hebDate)}</p>
  <div class="pair"><div><small>${esc(nm('candles'))}</small><strong>${show(fri.zmanim.candles || fri.zmanim.candlesAfter)}</strong></div>
  <div><small>${esc(nm('havdala'))}</small><strong>${show(sat.zmanim.havdala || sat.zmanim.candlesAfter)}</strong></div></div></section>
  <h3>${esc(DOW_LONG[S.lang][5])}</h3><ul class="list">${line('plag', fri.zmanim.plag)}${line('candles', fri.zmanim.candles)}${line('shkia', fri.zmanim.shkia)}${line('tzeit', fri.zmanim.tzeit)}</ul>
  <h3>${esc(DOW_LONG[S.lang][6])}</h3><ul class="list">${line('sofShema', sat.zmanim.sofShema)}${line('sofTefila', sat.zmanim.sofTefila)}${line('minchaGedola', sat.zmanim.minchaGedola)}${line('shkia', sat.zmanim.shkia)}${line('havdala', sat.zmanim.havdala)}</ul>
  ${sat.avot || mev || sat.holidays.length || sat.chabad.length ? `<div class="card ev">
    ${sat.avot ? `<p>${esc(t().avot)}: ${esc(sat.avot)}</p>` : ''}
    ${mev ? `<p><b>${esc(t().mevarchim)} — ${esc(mev.month)}</b></p><p>${esc(t().molad)}: ${esc(mev.molad)}</p><p>${esc(t().roshChodesh)}: ${esc(mev.roshChodesh)}</p>` : ''}
    ${[...fri.holidays, ...sat.holidays, ...fri.chabad, ...sat.chabad].map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : ''}`;
}

function renderSettings() {
  const T = t(), L = loc();
  const opt = (v, cur, label) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(label)}</option>`;
  return `<div class="set">
  <label>${esc(T.lang)}<select id="lang">${opt('ru', S.lang, 'Русский')}${opt('he', S.lang, 'עברית')}</select></label>
  <label>${esc(T.theme)}<select id="theme">${opt('classic', S.theme, S.lang === 'ru' ? 'Классика' : 'קלאסי')}${opt('light', S.theme, S.lang === 'ru' ? 'Светлая' : 'בהיר')}${opt('night', S.theme, S.lang === 'ru' ? 'Ночь' : 'לילה')}</select></label>
  <label>${esc(T.city)}<select id="city">${CITIES.map((c, i) => opt(i, S.custom ? -1 : S.city, S.lang === 'he' ? c[1] : c[0])).join('')}${opt(-1, S.custom ? -1 : S.city, S.lang === 'ru' ? 'Свои координаты…' : 'קואורדינטות…')}</select></label>
  <div class="coords"><input id="lat" inputmode="decimal" placeholder="lat" value="${S.custom ? S.custom.lat : ''}"><input id="lng" inputmode="decimal" placeholder="lng" value="${S.custom ? S.custom.lng : ''}"><button data-act="coords">OK</button></div>
  <p class="note">${esc(L.tz)} · ${esc(S.lang === 'ru' ? 'GPS будет в приложении из Google Play' : 'GPS יהיה באפליקציה מ-Google Play')}</p>
  <label>${esc(T.profile)}<select id="profile">${Object.entries(PROFILES).map(([k, p]) => opt(k, S.profile, p.name[S.lang] + (p.status === 'pending' ? ' ⚠' : ''))).join('')}</select></label>
  <label>${esc(T.candleMin)}<select id="candleMinutes">${opt('', S.overrides.candleMinutes || '', '—')}${OVERRIDES.candleMinutes.map((m) => opt(m, S.overrides.candleMinutes || '', m)).join('')}</select></label>
  <label>${esc(T.havdalaM)}<select id="havdala">${opt('', S.overrides.havdala || '', '—')}${OVERRIDES.havdala.map((o) => opt(o.id, S.overrides.havdala || '', o[S.lang])).join('')}</select></label>
  <label>${esc(T.misheyakirM)}<select id="misheyakir">${opt('', S.overrides.misheyakir || '', '—')}${OVERRIDES.misheyakir.map((o) => opt(o.id, S.overrides.misheyakir || '', o[S.lang])).join('')}</select></label>
  <button class="wide" data-act="rem">${esc(T.setReminders)}</button>
  <button class="wide" data-act="welcome">${esc(T.howInstall)}</button>
  <h3>${esc(T.visible)}</h3>
  <ul class="list vis">${ALL_IDS.filter((id) => id !== 'candlesAfter').map((id) => `<li><label class="chk"><input type="checkbox" data-vis="${id}"${S.visible.includes(id) ? ' checked' : ''}> ${esc(nm(id))}</label></li>`).join('')}</ul>
  <p class="note">${esc(T.notifNote)}</p></div>`;
}

const REM_IDS = ['alos', 'misheyakir', 'netz', 'sofShema', 'sofTefila', 'chatzot', 'minchaGedola', 'plag', 'candles', 'shkia', 'tzeit', 'havdala', 'fastStart', 'fastEnd'];
function renderReminders() {
  const T = t();
  return `<header class="top"><b>${esc(T.setReminders)}</b><button class="rembtn" data-act="remdone">${esc(T.done)}</button></header>
  <p class="note">${esc(T.remHelp)}</p>
  <ul class="list remlist">${REM_IDS.map((id) => {
    const cur = S.reminders[id];
    const preset = [null, 5, 10, 15];
    const custom = cur != null && !preset.includes(cur);
    return `<li><span class="rn nm">${icon(id)}${esc(nm(id))}</span><div class="chips">${preset.map((m) => `<button data-rem-id="${id}" data-rem-min="${m ?? ''}" class="${(cur ?? null) === m ? (m == null ? 'on off' : 'on') : ''}">${m == null ? esc(T.off) : m + ' ' + esc(T.m)}</button>`).join('')}
    <label class="own${custom ? ' on' : ''}"><input type="number" inputmode="numeric" min="1" max="600" data-rem-own="${id}" value="${custom ? cur : ''}" placeholder="${esc(T.own)}"> ${esc(T.m)}</label></div></li>`;
  }).join('')}</ul>
  ${'Notification' in window && Notification.permission !== 'granted' ? `<button class="wide solid" data-act="perm">${esc(T.allowNotif)}</button>` : ''}
  <p class="note">${esc(T.notifNote)}</p>`;
}

let faqQuery = '', faqCat = null;
function faqItem(it, L, T) {
  return `<details class="qa"><summary><span class="nm">${icon(it[1])}${esc(it[2][L][0])}</span></summary><p>${esc(it[2][L][1])}</p>${it[3] ? `<p class="src">${esc(T.source)}: ${esc(it[3])}</p>` : ''}</details>`;
}
function faqBody() {
  const T = t(), L = S.lang, q = faqQuery.trim().toLowerCase();
  if (q) {
    const items = FAQ.filter((it) => (it[2][L][0] + ' ' + it[2][L][1]).toLowerCase().includes(q));
    return items.length ? items.map((it) => faqItem(it, L, T)).join('') : `<p class="note">${esc(T.noResults)}</p>`;
  }
  if (faqCat) {
    const c = FAQ_CATS.find((x) => x.id === faqCat);
    return `<button class="back" data-act="faqback">‹ ${esc(T.allTopics)}</button><h3 class="nm cath">${icon(c.icon)}${esc(c[L])}</h3>` +
      FAQ.filter((it) => it[0] === faqCat).map((it) => faqItem(it, L, T)).join('');
  }
  return `<div class="tiles">${FAQ_CATS.map((c) => `<button class="tile" data-cat="${c.id}">${icon(c.icon)}<span>${esc(c[L])}</span><small>${FAQ.filter((it) => it[0] === c.id).length}</small></button>`).join('')}</div>`;
}
function renderFaq() {
  const T = t();
  return `<header class="top"><b>${esc(T.faq)}</b></header>
  <input id="faqq" class="search" type="search" placeholder="${esc(T.search)}" value="${esc(faqQuery)}">
  <div id="faqlist">${faqBody()}</div>
  <p class="note draft">${esc(T.faqDraft)}</p>
  <div class="card ask"><b>${esc(T.notFound)}</b><p>${esc(T.askLater)}</p><button class="wide" disabled>${esc(T.askBtn)}</button></div>`;
}

function render() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'he' ? 'rtl' : 'ltr';
  document.body.dataset.theme = S.theme;
  const T = t();
  document.querySelectorAll('.tabs [data-view]').forEach((b) => { const v = b.dataset.view; b.innerHTML = icon('tab' + v[0].toUpperCase() + v.slice(1)) + `<span>${esc(T[v])}</span>`; b.classList.toggle('on', b.dataset.view === (view === 'reminders' ? prevView : view)); });
  const main = document.getElementById('main');
  main.innerHTML = view === 'faq' ? renderFaq() : view === 'reminders' ? renderReminders() : view === 'now' ? renderNow() : view === 'today' ? renderToday() : view === 'shabbat' ? renderShabbat() : renderSettings();
}

async function sysNotify(msg) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
    if (reg) reg.showNotification('Зманим', { body: msg, icon: 'icons/icon-192.png', tag: msg });
    else new Notification('Зманим', { body: msg });
  } catch {}
}
function toast(msg) {
  sysNotify(msg);
  const box = document.getElementById('toast');
  box.textContent = msg; box.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { box.hidden = true; }, 15000);
}
// Reminders: checked every 10 s while the page is open.
function checkReminders() {
  const L = loc(), ms = nowIn(L).toMillis();
  for (const e of timeline(L, nowIn(L).toISODate())) {
    const before = S.reminders[e.id === 'candlesAfter' ? 'candles' : e.id];
    if (before == null || before === '') continue;
    const at = e.t - before * 60000, key = e.id + e.t;
    if (ms >= at && ms < e.t && !fired.has(key)) {
      fired.add(key);
      toast(`${t().soon}: ${nm(e.id)} — ${fmt(e.t, L.tz)} (${t().in} ${dur(e.t - ms)})`);
    }
  }
}

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-view],[data-act],[data-row],[data-rem-id],[data-cat],[data-cat-go]');
  if (!b) return;
  if (b.dataset.catGo) { view = 'faq'; faqCat = b.dataset.catGo; faqQuery = ''; render(); window.scrollTo(0, 0); return; }
  if (b.dataset.cat) { faqCat = b.dataset.cat; render(); window.scrollTo(0, 0); return; }
  if (b.dataset.act === 'faqback') { faqCat = null; render(); return; }
  if (b.dataset.remId) {
    const v = b.dataset.remMin === '' ? undefined : +b.dataset.remMin;
    S.reminders = { ...S.reminders, [b.dataset.remId]: v }; save(); render(); return;
  }
  if (b.dataset.act === 'perm') { try { Notification.requestPermission().then(() => render()); } catch {} return; }
  if (b.dataset.act === 'welcomeok') { S.welcomeDone = true; save(); render(); return; }
  if (b.dataset.act === 'welcome') { S.welcomeDone = false; save(); view = 'now'; render(); return; }
  if (b.dataset.act === 'rem') { prevView = view; view = 'reminders'; render(); return; }
  if (b.dataset.act === 'remdone') { view = prevView || 'now'; render(); return; }
  if (b.dataset.view) { view = b.dataset.view; openRow = null; if (view === 'faq') faqCat = null; render(); }
  else if (b.dataset.act === 'prev') { dayOffset--; render(); }
  else if (b.dataset.act === 'next') { dayOffset++; render(); }
  else if (b.dataset.act === 'coords') {
    const lat = parseFloat(document.getElementById('lat').value.replace(',', '.')), lng = parseFloat(document.getElementById('lng').value.replace(',', '.'));
    if (isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) { S.custom = { lat, lng }; save(); render(); }
  } else if (b.dataset.row) { openRow = openRow === b.dataset.row ? null : b.dataset.row; render(); }
});
document.addEventListener('input', (ev) => {
  if (ev.target.id !== 'faqq') return;
  faqQuery = ev.target.value;
  document.getElementById('faqlist').innerHTML = faqBody();
});
document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (el.id === 'lang' || el.id === 'theme' || el.id === 'profile') S[el.id] = el.value;
  else if (el.id === 'city') { const v = +el.value; if (v >= 0) { S.city = v; S.custom = null; } }
  else if (['candleMinutes', 'havdala', 'misheyakir'].includes(el.id)) { S.overrides = { ...S.overrides, [el.id]: el.id === 'candleMinutes' ? (+el.value || undefined) : (el.value || undefined) }; }
  else if (el.dataset.vis) { const id = el.dataset.vis; S.visible = el.checked ? [...new Set([...S.visible, id, ...(id === 'candles' ? ['candlesAfter'] : [])])] : S.visible.filter((x) => x !== id && !(id === 'candles' && x === 'candlesAfter')); }
  else if (el.dataset.remOwn) { const n = Math.round(+el.value); S.reminders = { ...S.reminders, [el.dataset.remOwn]: el.value === '' || !(n > 0) ? undefined : Math.min(600, n) }; }
  else return;
  save(); render();
});

render();
setInterval(() => { if (view === 'now') render(); checkReminders(); }, 10000);
checkReminders();
