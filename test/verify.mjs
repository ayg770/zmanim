// Compares the engine (Chabad profile) with the verified Moscow 5787 daily reference.
import fs from 'fs';
import { computeDay, roundForDisplay, fmt } from '../src/engine.js';
const ref = JSON.parse(fs.readFileSync(new URL('./reference_moscow_5787.json', import.meta.url)));
const loc = { lat: 55.7558, lng: 37.6173, elevation: 0, tz: 'Europe/Moscow', name: 'Moscow' };
const cols = ['misheyakir', 'netz', 'sofShema', 'sofTefila', 'chatzot', 'minchaGedola', 'shkia', 'candles', 'tzeit', 'havdala'];
let n = 0, bad = [];
for (const r of ref) {
  const d = computeDay(r[0], loc, 'chabad', {}, { erevShabbatOrYT: true, motzeiShabbatOrYT: true });
  cols.forEach((id, i) => {
    const z = d.zmanim[id]; let mine = fmt(roundForDisplay(z.t, id === 'chatzot' ? 'end' : z.kind), loc.tz);
    n++; if (mine !== r[i + 1]) bad.push(`${r[0]} ${id}: ref ${r[i + 1]} engine ${mine}`);
  });
}
console.log(`compared ${n} values, mismatches ${bad.length}`); console.log(bad.slice(0, 20).join('\n'));
process.exit(bad.length ? 1 : 0);
