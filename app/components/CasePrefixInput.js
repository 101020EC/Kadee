"use client";

// ช่องตัวย่อหน้าเลขแฟ้มคดี (ดปบ.ร.) — หน้าตาแบบช่องคำนำหน้าชื่อ แต่ใช้สีตามธีมแท็บ ไม่มีคำเตือน
// (docs/grill-2026-12-17-case-prefix-signatures.md D1) · ค่าเริ่มต้นมาจากตั้งค่า (D6)
// ความกว้างวัดจาก span ซ่อนแบบเดียวกับ PersonTitleInput

import { useLayoutEffect, useRef, useState } from 'react';

export default function CasePrefixInput({ value, onChange, placeholder = 'ดปบ.ร.', name = 'case_prefix' }) {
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
    <label className="case-prefix-box">
      <input
        ref={ref}
        type="text"
        name={name}
        className="case-prefix"
        value={value}
        onChange={onChange}
        aria-label="ตัวย่อหน้าเลขแฟ้มคดี"
        autoComplete="off"
        style={width ? { width } : undefined}
      />
      <span ref={measureRef} className="case-prefix-measure" aria-hidden="true">{value || placeholder}</span>
    </label>
  );
}
