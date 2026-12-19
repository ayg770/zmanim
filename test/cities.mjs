import tzlookup from 'tz-lookup';
import { computeDay, roundForDisplay, fmt } from '../src/engine.js';
import { PROFILES } from '../src/profiles.js';
const cities = [['Москва',55.7558,37.6173],['Санкт-Петербург',59.9343,30.3351],['Мурманск',68.9585,33.0827],['Новосибирск',55.0084,82.9357],['Владивосток',43.1155,131.8855]];
const ids=['alos','misheyakir','netz','sofShema','chatzot','plag','shkia','tzeit','havdala'];
for (const day of ['2027-06-21','2027-12-21']) for (const [n,lat,lng] of cities) {
  const loc={lat,lng,tz:tzlookup(lat,lng),name:n};
  for (const p of ['chabad','sephardiZmaniyot']) {
    const d=computeDay(day,loc,p,{}, {erevShabbatOrYT:true,motzeiShabbatOrYT:true});
    if (d.polar) { console.log(day,n,p,'POLAR',d.polar); continue; }
    console.log(day,n.padEnd(16),loc.tz.padEnd(18),p.padEnd(16),ids.map(i=>{const z=d.zmanim[i];return i+'='+fmt(roundForDisplay(z?.t,z?.kind),loc.tz)+(z?.highLat?'*':'')}).join(' '));
  }
}
