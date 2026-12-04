"use client";

// ช่องคำนำหน้าชื่อ: กรอบสีปกติ แถบเหลืองล้อมแค่ตัวอักษร (docs/grill-2026-12-04-prefix-datepicker.md Q4)
// วัดความกว้างจริงของข้อความด้วย span ซ่อนที่ใช้ฟอนต์เดียวกัน (canvas วัดผิดเพราะ webfont, ch ก็กว้างเกิน)

import { useLayoutEffect, useRef, useState } from 'react';
import { PERSON_TITLES } from '@/app/lib/personTitle';

export default function PersonTitleInput({ value, onChange }) {
  const ref = useRef(null);
  const measureRef = useRef(null);
  const [width, setWidth] = useState(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const m = measureRef.current;
    if (!el || !m) return;
    const cs = getComputedStyle(el);
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    setWidth(Math.ceil(m.getBoundingClientRect().width + pad + 2));
  }, [value]);

  return (
    <label className="person-title-box">
      <input
        ref={ref}
        type="text"
        name="person_title"
        className="person-title"
        list="person-title-options"
        value={value}
        onChange={onChange}
        aria-label="คำนำหน้าชื่อ"
        autoComplete="off"
        style={width ? { width } : undefined}
      />
      {/* ว่าง = กว้างเท่า "MR." ให้ยังเห็นแถบเหลืองว่าต้องใส่ */}
      <span ref={measureRef} className="person-title-measure" aria-hidden="true">{value || 'MR.'}</span>
      <datalist id="person-title-options">
        {PERSON_TITLES.map(t => <option key={t} value={t} />)}
      </datalist>
    </label>
  );
}
