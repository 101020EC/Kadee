// grill 2026-12-10 (customshub D134): "may I?" before something that the schedule can close.
// - Kadee's page asks before opening the ตั้งค่า panel (names) — Q3.
// - customshub's own Kadee asks before a member's upload / generate / names save (R2), sending `by` = the member's e-mail,
//   so one schedule, one count and one Telegram cover both.
// Closed → the same quota answer + app_logs + Telegram (≤ 5 per device per day); open → {ok:true}. Never says when it opens again.
import { NextResponse } from 'next/server';
import { closedResponse, isOpen } from '@/app/lib/gate';

export const dynamic = 'force-dynamic';

const KINDS = ['settings', 'upload', 'generate', 'settings_save'];

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const kind = KINDS.includes(body.kind) ? body.kind : 'settings';
  const by = String(body.by || '').slice(0, 120);
  const who = by ? `customshub: ${by}` : String(body.proposer_name || '').slice(0, 80);
  const closed = await closedResponse(request, kind, who);
  return closed || NextResponse.json({ ok: true });
}

// The page greys out ตั้งค่า while closed (2026-12-10 owner): a quiet status read — nothing logged, no Telegram.
export async function GET() {
  return NextResponse.json({ open: await isOpen() }, { headers: { 'Cache-Control': 'no-store' } });
}
