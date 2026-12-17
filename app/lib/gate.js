// grill 2026-12-10 (customshub D134): Kadee's usage schedule on the server. settings/schedule is written by Hub › Setting ›
// แอปพลิเคชัน › Kadeepd; Kadee only reads it (on every check — customshub D150: no 60 s copy, so opening in Hub works at once) and decides by itself. Closed → upload / generate / the shared
// names answer like an AI quota-out (429 {quota:true}) and the page shows the sad-sloth popup; each attempt goes to app_logs and
// Telegram (≤ 5 per device per Thai day).
import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/app/lib/firebaseAdmin';
import { escapeHtml, sendTelegramMessage } from '@/app/lib/logger';
import * as S from '@/app/lib/schedule';

// customshub D150: read on every check (page load / upload / generate / names only). Each Vercel instance kept its own 60 s
// copy, so after Hub opened Kadee it could still answer "closed" for up to a minute. `cache` = the last good copy, used only
// when Firestore cannot be read.
let cache = null;

export async function loadSchedule() {
  let saved = null;
  try {
    if (db) saved = (await db.collection('settings').doc('schedule').get()).data() || null;
  } catch (e) {
    console.warn('[schedule]', e.message); // keep the last good copy, else the defaults
    if (cache) return cache;
  }
  cache = S.normalize('kadee', saved);
  return cache;
}

export function deviceOf(request) {
  const d = String(request.headers.get('x-device-id') || '');
  if (/^[\w-]{8,64}$/.test(d)) return d;
  const ip = String(request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  return `ip-${crypto.createHash('sha256').update(`ip|${ip}`).digest('hex').slice(0, 8)}`;
}

// 2026-12-10 owner: the ตั้งค่า (names) kinds are greyed out on the page while closed — logged, but never a Telegram alert and
// never counted against the 5-per-day alert cap.
const SILENT = new Set(['settings', 'settings_save']);

const KIND_TH = { upload: 'แนบ PDF', generate: 'สร้างบันทึกข้อความ', settings: 'เปิดตั้งค่าชื่อ', settings_save: 'บันทึกชื่อในตั้งค่า' };

/** Someone used Kadee while closed: app_logs + count + Telegram for the first 5 per device per day. Never throws. */
export async function noteClosed(request, kind, proposer = '', now = Date.now()) {
  const device = deviceOf(request);
  const silent = SILENT.has(kind);
  let count = 1;
  try {
    if (db && !silent) {
      const day = S.thaiDay(now);
      const ref = db.collection('closedHits').doc(`${day}_${crypto.createHash('sha256').update(device).digest('hex').slice(0, 24)}`);
      count = await db.runTransaction(async tx => {
        const n = ((await tx.get(ref)).data()?.count || 0) + 1;
        tx.set(ref, { count: n, day, expireAt: new Date(now + 3 * 86400e3) });
        return n;
      });
    }
    if (db) {
      await db.collection('app_logs').add({
        proposer_name: proposer || null, template: null, event: 'closed', status: 'closed',
        detail: { kind, device }, error: null, created_at: new Date(now).toISOString(),
      });
    }
  } catch (e) { console.warn('[closed log]', e.message); }
  if (!silent && count <= S.ALERTS_PER_DEVICE_DAY) {
    const time = new Date(now).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });
    const hub = proposer.startsWith('customshub: ');
    await sendTelegramMessage(`🚫 <b>มีคนพยายามใช้ ${hub ? 'Kadee ใน customshub' : 'Kadee'} ขณะระบบปิด</b>\n• ${KIND_TH[kind] || escapeHtml(kind)}\n` +
      (hub ? `• ผู้ใช้: ${escapeHtml(proposer.slice(12))}\n` : proposer ? `• ผู้เสนอ (ที่เครื่องนี้จำไว้): ${escapeHtml(proposer)}\n` : '') +
      `• เวลา: ${time}\n• เครื่อง: ${escapeHtml(device.slice(0, 8))}` +
      (count === S.ALERTS_PER_DEVICE_DAY ? `\n• ครบ ${count} ครั้งของเครื่องนี้วันนี้ — จะไม่แจ้งอีกจนถึงพรุ่งนี้` : ''));
  }
}

export const QUOTA_MSG = 'Free API quota limit reached — กรุณาลองใหม่ภายหลัง';

/** null = open; otherwise the 429 response to return (the attempt is already logged). */
export async function closedResponse(request, kind, proposer = '', now = Date.now()) {
  const s = await loadSchedule();
  if (S.statusAt(s, now).open) return null;
  await noteClosed(request, kind, proposer, now);
  return NextResponse.json({ error: QUOTA_MSG, quota: true }, { status: 429 });
}

/** Open right now? For the page to grey out ตั้งค่า — no log, no alert, no reopen date. */
export async function isOpen(now = Date.now()) {
  return S.statusAt(await loadSchedule(), now).open;
}

export function _reset() { cache = null; }
