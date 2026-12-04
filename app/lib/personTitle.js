// คำนำหน้าชื่อผู้ขออนุญาต แยกเป็นช่องของตัวเองในฟอร์ม (docs/grill-2026-12-04-prefix-datepicker.md Q2)
// PDF ใบขนฯ บางใบให้คำนำหน้าผิด จึงแยกออกมาเน้นสีให้เจ้าหน้าที่ตรวจก่อน

// เรียงยาวก่อนสั้น: "นางสาว" ต้องจับก่อน "นาง", "MRS." ก่อน "MR."
export const PERSON_TITLES = ['MR.', 'MRS.', 'MS.', 'MISS', 'นาย', 'นาง', 'นางสาว', 'เด็กชาย', 'เด็กหญิง'];

const THAI_TITLES = ['นางสาว', 'เด็กชาย', 'เด็กหญิง', 'นาย', 'นาง'];
const LATIN_TITLE = /^(MRS|MR|MS|MISS|DR)\.?(?=\s|$)\s*/i;

/** "MR. AHMAD BIN ALI" → { title: "MR.", name: "AHMAD BIN ALI" }; "นายฮัมดัม" → { title: "นาย", name: "ฮัมดัม" } */
export function splitPersonTitle(full) {
  const s = String(full ?? '').trim();
  const latin = s.match(LATIN_TITLE);
  if (latin) {
    const word = latin[1].toUpperCase();
    return { title: word === 'MISS' ? 'MISS' : `${word}.`, name: s.slice(latin[0].length) };
  }
  for (const t of THAI_TITLES) {
    if (s.startsWith(t) && s.length > t.length) return { title: t, name: s.slice(t.length).trim() };
  }
  return { title: '', name: s };
}

/** คำนำหน้าไทยติดชื่อ (นายฮัมดัม) ภาษาอังกฤษเว้นวรรค (MR. AHMAD) — ช่องว่างนี้กลายเป็น NBSP ตอนสร้างไฟล์ */
export function joinPersonTitle(title, name) {
  const t = String(title ?? '').trim();
  const n = String(name ?? '').trim();
  if (!t) return n;
  if (!n) return t;
  return /[ก-๙]$/.test(t) ? t + n : `${t} ${n}`;
}
