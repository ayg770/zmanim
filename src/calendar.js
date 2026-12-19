// Calendar layer: Hebrew date, holidays, parsha, fasts, Rosh Chodesh, molad, Chabad days,
// Pirkei Avot, Omer – in Russian and Hebrew. Combined with the engine into getDay().
import { HDate, HebrewCalendar, Molad, Sedra, flags, gematriya } from '@hebcal/core';
import { DateTime } from 'luxon';
import { computeDay } from './engine.js';
import { MONTHS, DOW, PARSHA_RU, HOLIDAY_RU, CHABAD_DAYS, plural } from './i18n.js';

const isoToHDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new HDate(new Date(y, m - 1, d)); };
const hdToIso = (hd) => { const g = hd.greg(); return `${g.getFullYear()}-${String(g.getMonth() + 1).padStart(2, '0')}-${String(g.getDate()).padStart(2, '0')}`; };
const addDays = (iso, n) => DateTime.fromISO(iso).plus({ days: n }).toISODate();
const dowOf = (iso) => DateTime.fromISO(iso).weekday % 7; // 0 = Sunday

const evCache = new Map();
function eventsOn(iso, il) {
  const k = iso + il;
  if (!evCache.has(k)) {
    const hd = isoToHDate(iso);
    const evs = HebrewCalendar.calendar({ start: hd, end: hd, il, noModern: true, sedrot: false, omer: true, shabbatMevarchim: false });
    evCache.set(k, evs);
  }
  return evCache.get(k);
}
const isYomTov = (iso, il) => eventsOn(iso, il).some((e) => e.getFlags() & flags.CHAG);
const isHoly = (iso, il) => dowOf(iso) === 6 || isYomTov(iso, il);

export function hebDateString(iso, lang) {
  const hd = isoToHDate(iso);
  const mon = MONTHS[lang][hd.getMonthName()] || hd.getMonthName();
  return lang === 'he' ? `${gematriya(hd.getDate())} ${mon} ${gematriya(hd.getFullYear() % 1000)}` : `${hd.getDate()} ${mon} ${hd.getFullYear()}`;
}

function holidayName(e, lang) {
  const d = e.getDesc();
  if (lang === 'he') return d.startsWith('Rosh Hashana ') && /\d/.test(d) ? 'ראש השנה' : e.render('he-x-NoNikud');
  if (d.startsWith('Rosh Chodesh ')) return 'Рош Ходеш ' + (MONTHS.ru[d.slice(13)] || d.slice(13));
  if (d.startsWith('Rosh Hashana ') && /\d/.test(d)) return 'Рош а-Шана';
  return HOLIDAY_RU[d] || e.render('he-x-NoNikud');
}

export function parshaFor(iso, lang, il = false) {
  // Parsha of the coming Shabbat (or today, if Shabbat)
  const sat = addDays(iso, (6 - dowOf(iso) + 7) % 7);
  const hd = isoToHDate(sat);
  const s = new Sedra(hd.getFullYear(), il);
  const r = s.lookup(hd);
  if (r.chag) return null;
  if (lang === 'he') return r.parsha.map((p) => HE_PARSHA[p] || p).join('־');
  return r.parsha.map((p) => PARSHA_RU[p] || p).join('-');
}
const HE_PARSHA = {
  Bereshit: 'בראשית', Noach: 'נח', 'Lech-Lecha': 'לך לך', Vayera: 'וירא', 'Chayei Sara': 'חיי שרה', Toldot: 'תולדות', Vayetzei: 'ויצא', Vayishlach: 'וישלח', Vayeshev: 'וישב', Miketz: 'מקץ', Vayigash: 'ויגש', Vayechi: 'ויחי',
  Shemot: 'שמות', Vaera: 'וארא', Bo: 'בא', Beshalach: 'בשלח', Yitro: 'יתרו', Mishpatim: 'משפטים', Terumah: 'תרומה', Tetzaveh: 'תצוה', 'Ki Tisa': 'כי תשא', Vayakhel: 'ויקהל', Pekudei: 'פקודי',
  Vayikra: 'ויקרא', Tzav: 'צו', Shmini: 'שמיני', Tazria: 'תזריע', Metzora: 'מצורע', 'Achrei Mot': 'אחרי מות', Kedoshim: 'קדושים', Emor: 'אמור', Behar: 'בהר', Bechukotai: 'בחוקותי',
  Bamidbar: 'במדבר', Nasso: 'נשא', "Beha'alotcha": 'בהעלותך', "Sh'lach": 'שלח', Korach: 'קרח', Chukat: 'חוקת', Balak: 'בלק', Pinchas: 'פינחס', Matot: 'מטות', Masei: 'מסעי',
  Devarim: 'דברים', Vaetchanan: 'ואתחנן', Eikev: 'עקב', "Re'eh": 'ראה', Shoftim: 'שופטים', 'Ki Teitzei': 'כי תצא', 'Ki Tavo': 'כי תבוא', Nitzavim: 'נצבים', Vayeilech: 'וילך', "Ha'azinu": 'האזינו', 'Vezot Haberakhah': 'וזאת הברכה',
};

// Pirkei Avot chapter(s) for a given Shabbat (Chabad: from after Pesach until before Rosh Hashana).
export function avotFor(satIso, lang, il = false) {
  const hd = isoToHDate(satIso);
  const m = hd.getMonth();
  if (m < 1 || m > 6) return null; // only between Nisan and Elul
  const year = hd.getFullYear();
  const pesachEnd = new HDate(il ? 21 : 22, 1, year);
  const rh = new HDate(1, 7, year + 1);
  const list = [];
  let d = hdToIso(pesachEnd.next());
  d = addDays(d, (6 - dowOf(d) + 7) % 7);
  while (d < hdToIso(rh)) {
    const h = isoToHDate(d);
    const skip = isYomTov(d, il) || (h.getMonth() === 5 && h.getDate() === 9);
    if (!skip) list.push(d);
    d = addDays(d, 7);
  }
  const i = list.indexOf(satIso);
  if (i < 0) return null;
  const full = Math.floor(list.length / 6) * 6, rem = list.length - full;
  const tail = { 0: [], 1: ['1-6'], 2: ['1-3', '4-6'], 3: ['1-2', '3-4', '5-6'], 4: ['1', '2', '3-4', '5-6'], 5: ['1', '2', '3', '4', '5-6'] }[rem];
  const lbl = i < full ? String((i % 6) + 1) : tail[i - full];
  const HN = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו'];
  if (lang === 'he') return lbl.includes('-') ? 'פרקים ' + lbl.split('-').map((x) => HN[x]).join('–') : 'פרק ' + HN[lbl];
  return 'гл. ' + lbl.replace('-', '–');
}

// Molad + Rosh Chodesh days, if this Shabbat is Shabbat Mevarchim.
export function mevarchimFor(satIso, lang) {
  const hd = isoToHDate(satIso);
  let nm = null;
  for (let i = 1; i <= 7; i++) { const d = hd.add(i, 'd'); if (d.getDate() === 1) { nm = d; break; } }
  if (!nm || nm.getMonth() === 7) return null; // no Shabbat Mevarchim before Tishrei
  const mo = new Molad(nm.getFullYear(), nm.getMonth());
  const rcDays = [];
  const prev = nm.prev();
  if (prev.getDate() === 30) rcDays.push(prev);
  rcDays.push(nm);
  const mon = MONTHS[lang][nm.getMonthName()] || nm.getMonthName();
  const dw = DOW[lang];
  const ch = mo.getChalakim();
  const moladTxt = lang === 'he'
    ? `${dw[mo.getDow()]} ${String(mo.getHour()).padStart(2, '0')}:${String(mo.getMinutes()).padStart(2, '0')} ו-${ch} חלקים`
    : `${dw[mo.getDow()]} ${String(mo.getHour()).padStart(2, '0')}:${String(mo.getMinutes()).padStart(2, '0')} и ${ch} ${plural(ch, 'хелек', 'хелека', 'хелеков')}`;
  const rc = rcDays.map((d) => `${dw[d.greg().getDay()]} ${d.greg().getDate()}.${d.greg().getMonth() + 1}`).join(' • ');
  return { month: mon, molad: moladTxt, roshChodesh: rc };
}

function chabadDays(iso, lang) {
  const hd = isoToHDate(iso);
  return CHABAD_DAYS.filter(([m, d]) => hd.getMonth() === m && hd.getDate() === d).map((x) => (lang === 'he' ? x[3] : x[2]));
}

/**
 * getDay(iso, loc, settings) → everything the app needs for one civil day.
 * settings: { profile, overrides, lang, il }
 */
export function getDay(iso, loc, settings = {}) {
  const { profile = 'chabad', overrides = {}, lang = 'ru', il = false } = settings;
  const todayHoly = isHoly(iso, il), tomorrow = addDays(iso, 1), tomorrowHoly = isHoly(tomorrow, il);
  let candleMode = null;
  if (tomorrowHoly && !todayHoly) candleMode = 'beforeShkia';
  else if (tomorrowHoly && todayHoly) candleMode = dowOf(tomorrow) === 6 ? 'beforeShkia' : 'afterHavdala';
  const motzei = todayHoly && !tomorrowHoly;
  const z = computeDay(iso, loc, profile, overrides, { erevShabbatOrYT: candleMode === 'beforeShkia', motzeiShabbatOrYT: motzei || candleMode === 'afterHavdala' });
  if (candleMode === 'afterHavdala' && z.zmanim.havdala) {
    z.zmanim.candlesAfter = { ...z.zmanim.havdala, kind: 'start' };
    if (!motzei) delete z.zmanim.havdala;
  }

  const evs = eventsOn(iso, il);
  const holidays = [], fasts = [];
  let omer = null;
  for (const e of evs) {
    const f = e.getFlags();
    if (f & flags.OMER_COUNT) { omer = e.omer; continue; }
    if (/^Erev /.test(e.getDesc()) && !(f & flags.MAJOR_FAST)) { holidays.push(holidayName(e, lang)); continue; }
    holidays.push(holidayName(e, lang));
    if (f & (flags.MINOR_FAST | flags.MAJOR_FAST) && e.getDesc() !== 'Yom Kippur' && !e.getDesc().startsWith('Erev')) {
      let start;
      if (f & flags.MAJOR_FAST) start = computeDay(addDays(iso, -1), loc, profile, overrides).zmanim.shkia?.t; // Tisha B'Av from previous sunset
      else start = z.zmanim.alos?.t;
      fasts.push({ name: holidayName(e, lang), start, end: z.zmanim.tzeit?.t, startHighLat: !!z.zmanim.alos?.highLat && !(f & flags.MAJOR_FAST) });
    }
  }
  // A major fast that starts this evening (Tisha B'Av): show its start today.
  for (const e of eventsOn(tomorrow, il)) {
    const f = e.getFlags();
    if (f & flags.MAJOR_FAST && !(f & flags.CHAG) && !e.getDesc().startsWith('Erev')) {
      fasts.push({ name: holidayName(e, lang), start: z.zmanim.shkia?.t, end: null, beginsTonight: true });
    }
  }
  const chabad = chabadDays(iso, lang);
  const isSat = dowOf(iso) === 6;
  return {
    iso, dow: dowOf(iso), hebDate: hebDateString(iso, lang), zmanim: z.zmanim, polar: z.polar, status: z.status,
    holidays, fasts, chabad, omer, candleMode, motzei,
    parsha: parshaFor(iso, lang, il),
    avot: isSat ? avotFor(iso, lang, il) : null,
    mevarchim: isSat ? mevarchimFor(iso, lang) : null,
  };
}

// The coming Shabbat bundle: Friday + Saturday together.
export function getShabbat(iso, loc, settings) {
  const fri = addDays(iso, (5 - dowOf(iso) + 7) % 7);
  const sat = addDays(fri, 1);
  return { fri: getDay(fri, loc, settings), sat: getDay(sat, loc, settings) };
}
