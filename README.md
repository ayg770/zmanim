# Zmanim app — engine and prototype

Halachic times app, Russian first, Hebrew second. Everything is computed on the device; no server or external zmanim database.

## Structure

| File | What it does |
|---|---|
| `src/profiles.js` | Halachic profiles as data (chabad, gra, mga, sephardiDegrees, sephardiZmaniyot) and the per-zman user overrides. |
| `src/engine.js` | `computeDay(isoDate, location, profileId, overrides, flags)` → all zmanim for a day, with high-latitude fallback and display rounding. |
| `src/calendar.js` | `getDay()` / `getShabbat()`: Hebrew date, holidays, fasts with start/end, Rosh Chodesh, molad, Shabbat Mevarchim, Chabad days, Pirkei Avot, Omer, candle-lighting and havdala logic (incl. Yom Tov next to Shabbat). |
| `src/i18n.js` | Russian / Hebrew strings, zman names and short explanations. |
| `src/cities.js` | City list for manual choice. |
| `src/app.js`, `docs/index.html` | Web prototype (Now / Today / Shabbat / Settings). |
| `test/verify.mjs` | Chabad profile vs. the verified Moscow 5787 table (3,570 values, must be 0 mismatches). |
| `test/cities.mjs`, `test/calendar.mjs` | Smoke tests across Russian cities, profiles and holiday edge cases. |

Build: `npm install && npx esbuild src/app.js --bundle --minify --format=iife --outfile=docs/app.js`
Test: `node test/verify.mjs`

## Halachic decisions encoded

- **Chabad (verified)**: alos 16.9°, misheyakir 10.2°, shaos zmaniyos from netz amiti/shkia amitis (1.583°), tzeit 6°, end of Shabbat 8.5°, candles 18 min, mincha gedola ≥ chatzot + 30 min. Source: chabad.org "About Our Zmanim Calculations".
- **High latitudes**: when a degree-based time does not occur (e.g. alos in Moscow in summer), the engine uses chatzot halaila and flags the value (`highLat: true`); the UI marks it with * and a "consult a rabbi" note. Polar day/night returns no times and a message.
- **Rounding**: start times rounded up, deadlines rounded down.
- **Decided (Dec 2026)**: candles 18 min before sunset in all profiles; end of Shabbat not by Rabbeinu Tam (8.5° until a rabbi gives the exact Sephardi value); northern summer handling on hold (current fallback stays, marked *).
- **Sephardi profiles are `pending`**: two variants built (degrees vs. proportional minutes), waiting for a rabbi to choose. Degree equivalents of Jerusalem at the equinox: 72 min ≈ 16.1°, 66 min ≈ 14.8°, 13.5 min ≈ 3.7°.

## Next steps (Claude Code, on the developer's computer)

1. Wrap as an Android app with Capacitor; GPS via `@capacitor/geolocation`, timezone via `tz-lookup`.
2. Reliable reminders with `@capacitor/local-notifications`: schedule the next 7 days of chosen reminders on every app open and after settings change.
3. Home-screen widget (Android) with the next zman.
4. Build signed AAB, Google Play Console: closed testing (12 testers × 14 days for a new personal account), then production.

## Licenses

kosher-zmanim LGPL-3.0 · @hebcal/core GPL-2.0-or-later (the app's source must be published under a GPL-compatible license) · luxon MIT · tz-lookup CC0.
