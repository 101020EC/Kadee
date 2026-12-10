# Grill 2026-12-10 — /setting: usage schedule (7 of every 28 days), log

**Status: LIVE 2026-12-10** — weight-report 733d842, Kadee 00d876f, customshub de0d886 (Hub secret KADEE_SA set). Checked live: Kadee closed → 429 + app_logs row; weight-report open; Hub Setting › แอปพลิเคชัน reads both apps. Incident same day: Kadee service account firebase-adminsdk-fbsvc lost its IAM roles (PERMISSION_DENIED on every Firestore call, both keys) — fixed by re-granting "Firebase Admin SDK Administrator Service Agent" + "Service Account Token Creator".

Paired with weight-report `GRILL_PLAN_V42.md` (same schedule design; weight-report also gets Manual switches + Gemini settings).

## Owner's ask
1. A settings page at `/setting`, behind a password.
2. Usage schedule: open 7 days in every 28. Kadee open **2–8 Dec 2569** and **30 Dec 2569–5 Jan 2570**, closed the 3 weeks between
   (weight-report 9–15 Dec, 6–12 Jan). While closed the app shows something like an AI-quota-ran-out screen. Calendar view in /setting.
3. Notify (Telegram) when someone uses the app while it is closed.
4. A log in /setting.

## Found (2026-12-10)
- Next.js 16 app router: `app/page.js` (1,826 lines, one client page), APIs `generate`, `upload`, `templates/*`, `vis-settings`.
  `/setting` = a new `app/setting/page.js`.
- Firestore (firebaseAdmin.js): `templates`, `app_logs` (every generate, success/error, via `logEvent`), `settings/vis`.
- Password today: `TEMPLATE_ADMIN_PASSWORD` (template upload, `/api/templates/verify-password`), no lockout.
- Telegram via `sendTelegramMessage` (logger.js).
- No AI in Kadee — the "quota" screen would be borrowed from weight-report's sad-sloth popup.
- Today is 10 Dec 2569 → by the owner's dates Kadee is **closed now** (9–29 Dec); deploying would close it at once.

## Decisions
(filled in as the grill goes)
- **Q1 (2026-12-10) Repeating cycle.** /setting holds: cycle start date, days open (7), cycle length (28); the app works out every window by
  itself and the calendar draws from that rule. **Plus (Claude's default):** a mode switch อัตโนมัติ / เปิดตลอด / ปิดตลอด for emergencies.
  weight-report: start 9 Dec 2569 (open 9–15 Dec, 6–12 Jan, 3–9 Feb …). Kadee: start 2 Dec 2569.
- **Q2 (2026-12-10, corrected by owner same day) Closed = the app looks normal until the read; then the quota popup.** Opening the site shows
  nothing different. weight-report: pick a photo → อ่านข้อมูลด้วย Gemini → the usual loading bar → sad-sloth "Free API Quota Limit Reached 🦥"
  popup (button ปิด only, no Manual). Kadee: attach the PDF → the usual "กำลังดำเนินการ..." screen → the same sloth popup (Kadee has no manual
  path, so the PDF is the only way in) → ปิด goes back to the upload screen. The reopen date is **not** shown. The server is what refuses
  (Kadee `/api/upload` + `/api/generate`, weight-report `/api/gemini` + `submit`), answering like a real quota-out. `/setting` always works.
- **Q3 (2026-12-10) Telegram when used while closed — at most 5 per device per day.** Sent when the quota popup really shows (after the
  read / the PDF). Text: "🚫 มีคนพยายามใช้ <app> ขณะระบบปิด" + what was tried, time, short device id, and (Kadee) the proposer name that device
  remembers. Every attempt also goes into the /setting log, Telegram or not. Same bot each app already uses.
  **Kadee also (owner):** while closed the ตั้งค่า panel on the first page (names of approvers / VIS staff / proposer) cannot be used — tapping
  it shows the same sloth popup (counts as an attempt), and `/api/vis-settings` POST refuses. (Claude's reading of "ตั้งไม่ให้กดตั้งค่า ที่ใส่ชื่อได้".)
- **Q4 (2026-12-10) New password `SETTING_PASSWORD`, same value in both apps.** Owner sets it in Vercel env (both projects); no fallback in code —
  unset = /setting stays locked. Free text (not 4 digits). 8 wrong tries → locked 15 min (like weight-report's PIN). A device that got in is
  remembered 30 days; changing the password logs every device out. Not shared with TEMPLATE_ADMIN_PASSWORD / SUMMARY_PIN / EXPORT_PIN.
- **Q6 (2026-12-10) Log = one list, newest first, 50 per page + โหลดเพิ่ม, no delete.** Row: time · type icon · what happened · who (Kadee proposer
  name / short device id). Filter chips: ทั้งหมด · ใช้งาน · ขณะระบบปิด · ตั้งค่า · ผิดพลาด. New events in both apps: attempts while closed,
  /setting sign-ins (right + wrong password), setting changes (old → new); Kadee also name changes in the ตั้งค่า panel. Kadee shows `app_logs`
  (upload / generate success + error); weight-report shows `log` (submit / edit / delete) — not `readlog` (already in customshub).
- **Q8 (2026-12-10) /setting layout.** Top: big status ("🟢 เปิดอยู่ ถึง 15 ธ.ค. 69" / "⚪ ปิด เปิดอีกครั้ง 30 ธ.ค. 69") + mode switch
  อัตโนมัติ / เปิดตลอด / ปิดตลอด. Calendar: this month + 2 ahead, can page; open days green, closed grey, today ringed, Thai months + พ.ศ.;
  the other app's open days as small dots. Below: start date (date picker), days open, cycle length — calendar previews while typing, takes
  effect only on บันทึก. Thai time; a window runs 00:00 first day → 23:59 last day. Then (weight-report) the Manual switches, log at the bottom.
  **Defaults (Claude):** the other app's dots come from the other app's own /setting API (server-to-server), using a token both accept — the
  token secret is derived from SETTING_PASSWORD only, so one sign-in works for both and nothing about the schedule is readable without it.
  Other app unreachable → calendar shows without dots.
- **Q9 (2026-12-10) Deploy straight in อัตโนมัติ, both apps.** Kadee closes the moment it goes live (10 Dec is inside 9–29 Dec) until 30 Dec 2569;
  weight-report stays open to 15 Dec. Owner chose this over starting Kadee in เปิดตลอด.
- **Q10 (2026-12-10, weight-report) While closed, สรุปผล / รายงาน / Export still work** (they handle saved data and need the PIN). Only the
  Gemini read and submit from the ชั่งน้ำหนัก page are refused. ดึงจากสรุปผล still follows its Q5 switch.

## Grill finished 2026-12-10 — nothing built yet
Build order (proposed): shared schedule helper (pure, tested) → weight-report /api/setting + page → Kadee /api/setting + app/setting page →
closed gates in both (server first) → Telegram + log events → deploy both in อัตโนมัติ (owner sets SETTING_PASSWORD in both Vercel projects first).

## Revision 2026-12-10 (b) — settings move to Hub (customshub D134)
- **R1 (2026-12-10) No /setting in Kadee or weight-report; everything is set in Hub's admin Setting.** Each app keeps its own copy and decides
  open/closed by itself: Kadee reads `settings/schedule` in its Firestore (kadee-4abe6), weight-report in weight-ht. Hub writes both through
  service accounts (weight-ht via `/api/weight-ht`, already there; Kadee needs a new secret `KADEE_SA` in Hub). Log + the Telegram 5/day count
  stay in each app's DB; Hub reads them to show. If Hub is down the apps still open/close on time.
  **Void by R1:** Q4 (SETTING_PASSWORD, lockout, 30-day device), the token/server-to-server part of Q8, the /setting page itself. Q1–Q3, Q5,
  Q6 (log content), Q8 (calendar look), Q9, Q10 still hold — their screens move into Hub.
- **R2 (2026-12-10) Hub's own Kadee and ใบชั่ง follow the same schedule for members; the admin is never closed.** Same quota popup after the
  PDF / the read, counted in the same Telegram (5/device/day) and log. Hub's ใบชั่ง checks weight-ht `settings/schedule`; Hub's Kadee checks
  Kadee's `settings/schedule` (copied into Hub at save time is not enough if Hub writes fail — read through Hub's function from kadee-4abe6).
- **R3 (2026-12-10) One set of Manual / ดึงจากสรุปผล switches covers weight-report and Hub's ใบชั่ง (members); admin always enabled.**
  **Defaults (Claude):** Hub Setting gets a new group "รอบเปิดใช้งาน" under ใบชั่งน้ำหนัก with 3 cards — one calendar for both apps (a colour
  each), settings per app (mode, start, days open, cycle; weight-report's Manual switches), log (tabs Kadee / weight-report). In the log a Hub
  member shows by e-mail, the standalone apps by proposer name / device id. Attempts while closed go to Telegram only, not Hub's bell.

## Revision (b) finished 2026-12-10 — nothing built yet
Build order (proposed): schedule helper (pure, tested, same copy in 3 repos) → weight-report + Kadee read `settings/schedule`, gate server +
popup, Telegram/log → Hub: KADEE_SA secret, admin actions, Setting group, gates in Hub's Kadee/ใบชั่ง → deploy (rules/secrets first, Hub last).
- **R4 (2026-12-10) Hub Setting layout = customshub PLAN.md D134 Q4** (heading แอปพลิเคชัน → rows Weight-report / Kadeepd → per-app page).
  Replaces R3's "รอบเปิดใช้งาน" group. Check after building in the iOS Simulator.
