// Halachic profiles. Each profile is pure data; the engine reads it.
// status: 'verified'  – checked against a published reference (chabad.org)
//         'standard'  – standard, widely published method
//         'pending'   – mechanism ready, waiting for a rabbi's decision
//
// Method kinds used below (see engine.js):
//   {deg: d}            sun d° below the horizon (before sunrise / after sunset)
//   {zmaniyot: m}       m proportional (GRA) minutes before sunrise / after sunset
//   {fixed: m}          m clock minutes
//   day: 'baalHatanya'  day = netz amiti (1.583°) → shkia amitis
//   day: 'gra'          day = sea-level sunrise → sea-level sunset
//   day: 'mga'          day = alos → tzeit of the given method (both ends)

// Degree equivalents of Jerusalem at the equinox (computed, see README):
// 72 min ≈ 16.1°, 66 min ≈ 14.8°, 45 min ≈ 10.4°, 13.5 min ≈ 3.7°

export const PROFILES = {
  chabad: {
    status: 'verified',
    name: { ru: 'Хабад (Алтер Ребе)', he: 'חב״ד (אדמו״ר הזקן)' },
    alos: { deg: 16.9 },
    misheyakir: { deg: 10.2 },
    day: 'baalHatanya',
    shema: 'day', tefila: 'day',
    tzeit: { deg: 6 },
    havdala: { deg: 8.5 },
    candleMinutes: 18,
    minchaGedolaMin30: true,
    highLat: 'chatzotLaila',   // chabad.org: when alos is not reached, alos = chatzot halaila
  },
  gra: {
    status: 'standard',
    name: { ru: 'Виленский Гаон (ГРА)', he: 'הגר״א' },
    alos: { deg: 16.1 },
    misheyakir: { deg: 11.5 },
    day: 'gra',
    shema: 'day', tefila: 'day',
    tzeit: { deg: 8.5 },
    havdala: { deg: 8.5 },
    candleMinutes: 18,
    minchaGedolaMin30: true,
    highLat: 'chatzotLaila',
  },
  mga: {
    status: 'standard',
    name: { ru: 'Маген Авраам', he: 'מגן אברהם' },
    alos: { deg: 16.1 },
    misheyakir: { deg: 11.5 },
    day: 'mga', mgaEdge: { deg: 16.1 },
    shema: 'day', tefila: 'day',
    tzeit: { deg: 8.5 },
    havdala: { deg: 8.5 },
    candleMinutes: 18,
    minchaGedolaMin30: true,
    highLat: 'chatzotLaila',
  },
  sephardiDegrees: {
    status: 'pending',
    name: { ru: 'Сефарды (р. Овадья Йосеф) — по градусам', he: 'ספרדי (הרב עובדיה) – לפי מעלות' },
    alos: { deg: 16.1 },
    misheyakir: { deg: 14.8 },
    day: 'gra',
    shema: 'mga', mgaEdge: { deg: 16.1 },     // lechatchila MGA for shema
    tefila: 'day',
    tzeit: { deg: 3.7 },
    havdala: { deg: 8.5 },                    // decided: not by Rabbeinu Tam (Geonim); exact value pending
    candleMinutes: 18,
    minchaGedolaMin30: true,
    highLat: 'chatzotLaila',
  },
  sephardiZmaniyot: {
    status: 'pending',
    name: { ru: 'Сефарды (р. Овадья Йосеф) — сезонные минуты', he: 'ספרדי (הרב עובדיה) – דקות זמניות' },
    alos: { zmaniyot: 72 },
    misheyakir: { zmaniyot: 66 },
    day: 'gra',
    shema: 'mga', mgaEdge: { zmaniyot: 72 },
    tefila: 'day',
    tzeit: { zmaniyot: 13.5 },
    havdala: { deg: 8.5 },                    // decided: not by Rabbeinu Tam
    candleMinutes: 18,
    minchaGedolaMin30: true,
    highLat: 'chatzotLaila',
  },
};

// Options the user may override per zman (Settings → "Мои настройки").
export const OVERRIDES = {
  candleMinutes: [18, 20, 22, 30, 40],
  havdala: [
    { id: 'deg8.5', m: { deg: 8.5 }, ru: '8,5° (Хабад)', he: '8.5° (חב״ד)' },
    { id: 'fixed50', m: { fixed: 50 }, ru: '50 минут', he: '50 דקות' },
  ],
  misheyakir: [
    { id: 'deg10.2', m: { deg: 10.2 }, ru: '10,2°', he: '10.2°' },
    { id: 'deg11', m: { deg: 11 }, ru: '11°', he: '11°' },
    { id: 'deg11.5', m: { deg: 11.5 }, ru: '11,5°', he: '11.5°' },
  ],
};
