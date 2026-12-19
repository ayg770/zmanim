# Start here (for Claude Code)

Read README.md first. The engine (`src/engine.js`, `src/calendar.js`, `src/profiles.js`) is verified: `node test/verify.mjs` must stay at 0 mismatches. Do not change halachic logic without the owner's approval.

## Stage 0 — Installable website (PWA), fastest way to show testers

`docs/` is already a PWA: `manifest.json`, `sw.js` (offline cache), icons. It only needs its own https address.
1. Create a GitHub repo, push the project, enable GitHub Pages from `docs/` (or deploy `docs/` to Netlify / Cloudflare Pages).
2. Open the address in Chrome on Android → menu ⋮ → "Install app": it gets its own icon and opens full-screen, works offline.
3. Limitation: a website cannot schedule notifications while closed. Reminders work while it is open. For reminders when closed, either Stage 1 (APK, local notifications, no server) or Web Push from a server (Supabase cron + edge function sending at each user's reminder times; the server then needs each user's settings and location).

## Stage 1 — Android APK for 2–3 testers

1. Create a Vite (or plain esbuild) web app from `src/` + `docs/index.html`; keep the UI as it is.
2. Add Capacitor (`@capacitor/core`, `@capacitor/android`), app id e.g. `ru.zmanim.app`, name "Зманим".
3. GPS: `@capacitor/geolocation`. On first open ask for location; fall back to the city list. Keep "custom coordinates".
4. Reminders: `@capacitor/local-notifications`.
   - On every app start, on resume and after any settings change: cancel all, then schedule the user's reminders for the next 14 days (Android allows up to ~500 pending).
   - Text in the user's language: "<zman name> через N мин — HH:MM".
   - Ask for notification permission (Android 13+) and exact-alarm permission (Android 12+), with a short explanation screen.
   - Reschedule after reboot (the plugin handles it when exact alarms are allowed).
5. Remove the "install to home screen" step from the welcome card inside the APK build (keep it for the web version).
6. Build a debug APK first (`npx cap open android` → Build APK), install on the owner's phone, then a signed release APK for testers.
7. Home-screen widget with the next zman — after testers confirm stage 1.

## Stage 2 — "Ask a question"

- Backend: Supabase (the owner already uses it). Table `questions` (id, created_at, lang, text, audio_url, device_token, status, answer, answered_at).
- In the app: "Не нашли ответ? Задать вопрос" → text, optionally a voice recording.
- Admin page for the owner: list of open questions, answer box; the answer is shown in the app (and as a notification).
- Owner decides: text only, or voice too.

## Stage 3 — Google Play

Signed AAB, Play Console account ($25 once), privacy policy page (location is used only on the device), closed testing with 12 testers × 14 days, then production. Consider RuStore too.

## Open decisions (ask the owner)

- Sephardi profile: degrees or proportional minutes (rabbi). Exact Sephardi end-of-Shabbat value.
- Northern summer (St Petersburg and further north): on hold; keep the * fallback.
- Q&A texts in `src/faq.js` are a draft and must be reviewed by a rabbi before release.
