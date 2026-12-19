import { getDay, getShabbat } from '../src/calendar.js';
import { fmt, roundForDisplay } from '../src/engine.js';
const loc = { lat: 55.7558, lng: 37.6173, tz: 'Europe/Moscow', name: 'Moscow' };
const show = (d) => [d.iso, d.hebDate, d.parsha, d.avot, JSON.stringify(d.mevarchim), d.holidays.join('; '), d.chabad.join('; '), d.fasts.map(f => f.name + ' ' + fmt(f.start, loc.tz) + '-' + fmt(f.end, loc.tz)).join(), d.omer ? 'omer ' + d.omer : '', d.candleMode || '', d.motzei ? 'motzei' : '', d.zmanim.candles ? 'candles ' + fmt(roundForDisplay(d.zmanim.candles.t, 'end'), loc.tz) : '', d.zmanim.candlesAfter ? 'candlesAfter ' + fmt(roundForDisplay(d.zmanim.candlesAfter.t,'start'), loc.tz) : '', d.zmanim.havdala ? 'havdala ' + fmt(roundForDisplay(d.zmanim.havdala.t, 'start'), loc.tz) : ''].filter(Boolean).join(' | ');
for (const lang of ['ru', 'he']) for (const iso of ['2026-11-07', '2026-12-04', '2026-12-05', '2026-12-20', '2027-04-21', '2027-04-22', '2027-04-23', '2027-04-24', '2027-05-01', '2027-06-11', '2027-06-12', '2027-08-11', '2027-08-12', '2027-09-25', '2027-10-01', '2027-10-02', '2027-10-03'])
  console.log(lang, show(getDay(iso, loc, { lang })));
