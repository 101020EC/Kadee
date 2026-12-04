"use client";

// ช่องวันที่ไทย ("15 กรกฎาคม 2569") ที่กดแล้วกางปฏิทินรายเดือน — ยังพิมพ์เองได้เหมือนเดิม
// docs/grill-2026-12-04-prefix-datepicker.md Q1

import { useEffect, useRef, useState } from 'react';

const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

const toArabic = (s) => s.replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 0x0e50));

/** "15 กรกฎาคม 2569" / "15/07/2569" → { y (ค.ศ.), m (0-11), d } หรือ null */
export function parseThaiDate(text) {
  const s = toArabic(String(text ?? '').trim());
  const named = s.match(/^(\d{1,2})\s+(\S+)\s+(\d{4})$/);
  if (named) {
    const m = MONTHS.indexOf(named[2]);
    if (m >= 0) return { y: +named[3] - 543, m, d: +named[1] };
  }
  const slash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash && +slash[2] >= 1 && +slash[2] <= 12) return { y: +slash[3] - 543, m: +slash[2] - 1, d: +slash[1] };
  return null;
}

export function formatThaiDate(y, m, d) {
  return `${d} ${MONTHS[m]} ${y + 543}`;
}

export default function ThaiDateInput({ name, value, onChange, required, placeholder, autoFocus }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const p = parseThaiDate(value);
    const t = new Date();
    return p ? { y: p.y, m: p.m } : { y: t.getFullYear(), m: t.getMonth() };
  });
  const wrapRef = useRef(null);

  // เปิดทุกครั้ง = กางเดือนของวันที่ในช่อง (ถ้าอ่านออก)
  const openPicker = () => {
    if (open) return;
    const p = parseThaiDate(value);
    if (p) setView({ y: p.y, m: p.m });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const emit = (text) => onChange({ target: { name, value: text } });
  const pick = (y, m, d) => { emit(formatThaiDate(y, m, d)); setOpen(false); };
  const shift = (delta) => setView(({ y, m }) => {
    const n = m + delta;
    return { y: y + Math.floor(n / 12), m: ((n % 12) + 12) % 12 };
  });

  const selected = parseThaiDate(value);
  const t = new Date();
  const first = new Date(view.y, view.m, 1).getDay();
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];

  return (
    <div className="thai-date" ref={wrapRef}>
      <input
        type="text"
        name={name}
        value={value}
        onChange={onChange}
        onFocus={openPicker}
        onClick={openPicker}
        required={required}
        placeholder={placeholder || 'เช่น 15 กรกฎาคม 2569'}
        autoComplete="off"
        autoFocus={autoFocus}
      />
      <i className="fa-regular fa-calendar thai-date-icon" aria-hidden="true"></i>
      {open && (
        <div className="thai-date-pop" role="dialog" aria-label="เลือกวันที่">
          <div className="thai-date-head">
            <button type="button" onClick={() => shift(-1)} aria-label="เดือนก่อน">
              <i className="fa-solid fa-chevron-left"></i>
            </button>
            <span>{MONTHS[view.m]} {view.y + 543}</span>
            <button type="button" onClick={() => shift(1)} aria-label="เดือนถัดไป">
              <i className="fa-solid fa-chevron-right"></i>
            </button>
          </div>
          <div className="thai-date-grid">
            {WEEKDAYS.map((w) => <span key={w} className="thai-date-wd">{w}</span>)}
            {cells.map((d, i) => d === null ? <span key={`e${i}`} /> : (
              <button
                type="button"
                key={d}
                className={[
                  'thai-date-day',
                  selected && selected.y === view.y && selected.m === view.m && selected.d === d ? 'is-selected' : '',
                  t.getFullYear() === view.y && t.getMonth() === view.m && t.getDate() === d ? 'is-today' : '',
                ].join(' ')}
                onClick={() => pick(view.y, view.m, d)}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="thai-date-foot">
            <button type="button" onClick={() => pick(t.getFullYear(), t.getMonth(), t.getDate())}>วันนี้</button>
            <span>พิมพ์เองในช่องได้</span>
          </div>
        </div>
      )}
    </div>
  );
}
