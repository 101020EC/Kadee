# Grill 2026-12-17 — case-number prefix field + signature alignment check

Status: **LIVE 2026-12-17** (user approved the pictures)

## Build notes

- Templates rewritten by `tools/fix-templates-2026-12-17.py` (lxml; edits only direct runs of
  top-level paragraphs, never the text boxes; keeps the run that held the placeholder so
  spacing runs' bold doesn't leak). Center tabs: proposer 5330 (all three), VIS p1 approver
  6300, VIS p1 หน.ฝบศ.2 1350, VIS p2 ผอ.สบศ. 7650. Checked in Mac Word at 70 %: every
  name/position pair centred on each other; ผอ.สบศ. position ends at the right margin.
- VIS p2 นายด่าน (1910) was in fact aligned — the earlier "8 mm off" reading was a mis-measure.
- `generate` renders `{{case_prefix}}`; a missing value (old tab left open) falls back to ดปบ.ร.
- Settings: `case_prefix`, `approver_1_position`, `approver_2_position` added to `settings/vis`
  defaults, POST payload, FIELD_LABELS (Telegram diff) and localStorage.
- Risk: if a template was ever uploaded to Firestore `templates`, that copy wins over
  `public/` — on 2026-12-04 the collection was empty.

## Request

1. รถไทย and MY ผิดพิธีการ: add a field in front of เลขแฟ้มคดี, styled like the
   person-title chip (grill 2026-12-04), holding `ดปบ.ร.`. User wanted a picture first
   (mockup shown in chat 2026-12-17).
2. Check all three generated documents: do names and positions line up? Report what
   should improve before changing anything.

## Facts found

- `ดปบ.ร.` is literal text in `public/PTK.docx` and `public/MY.docx`:
  `คดีที่ ดปบ.ร.{{case_number}}` (twice each — textbox + its fallback copy).
  VIS has no case number.
- Form label today: `เลขแฟ้มคดี (หลัง ดปบ.ร.)` (`app/page.js` ~1305); letters in the
  number open the "ตรวจสอบเลขแฟ้มคดี" popup (`hasLetters`).
- Download file name uses date + plate, not the case number; the server log and the
  fallback `Memo_<case>.docx` name use `case_number`.

## Signature check (sample render opened in Mac Word, 70 %)

| Doc | Block | How it is laid out | Result |
|---|---|---|---|
| PTK | ผู้เสนอ | centred paragraphs, left indent 1701 | name ↔ position aligned |
| PTK | ผู้อนุมัติ | centred, left column | aligned |
| MY | ผู้เสนอ | tab + leading spaces, left-aligned | **not centred on each other** (~5 mm with sample name; changes with name length) |
| MY | ผู้อนุมัติ | centred | aligned |
| VIS p1 | ผู้เสนอ / ผู้อนุมัติ / หน.ฝบศ.2 | runs of spaces, left-aligned | **proposer name vs position ~5 mm off; proposer and approver blocks not on one axis (~8 mm)**; shifts with every name length |
| VIS p2 | นิติกร / หน.ฝบศ.2 / ผอ.สบศ. | center tabs (grill 2026-11-09) | aligned |
| VIS p2 | นายด่าน (left column, center tab 1910) | center tab | name vs position looked ~8 mm off in Mac Word — verify on office PC |

Other things noticed:

- VIS p2 ส่วนราชการ typo: `ฝ่าบบริการศุลกากรที่ 2` → should be `ฝ่ายบริการศุลกากรที่ 2`.
- VIS p2 `ส่ง งานพรมแดนฯ ดำเนินการ` has an extra space after ส่ง.
- The proposer block sits at a different horizontal place in each of the three forms.
- `vis_settings.json`: vis_head_service_name and vis_director_name are both นายพิภพ พุทธสุข
  (หน.ฝบศ.2 and ผอ.สบศ.) — confirm that is intended (acting in both posts).

## Decisions

- **D1 prefix field look:** normal theme colour (follows the tab accent), **no** amber
  warning and **no** "ตรวจ…" hint line. Separate chip in front of the number, default `ดปบ.ร.`.
- **D2 VIS p2 director block (ผอ.สบศ.):** move name + position further right
  (today center tab 6650 twips, shared with หน.ฝบศ.2 above; text width 9071). **Flush right: +1.7 cm → center tab ~7650 twips** so
  "ผู้อำนวยการส่วนบริการศุลกากร" ends at the right margin. Check the position line
  (`{{vis_director_position}}`, may sit in a textbox/alt-content) moves with the name.
- **D3 fix misaligned name/position with center tabs** (like VIS p2): MY proposer +
  VIS p1 (proposer, approver, หน.ฝบศ.2). Overrides the 2026-11-09 "don't touch VIS p1"
  choice. Also recheck VIS p2 นายด่าน (center tab 1910) that looked off in Mac Word.
- **D5 proposer block on one axis in all three forms:** center tab **5330 twips** from the
  left margin (≈ 9.4 cm; all three templates share margins L1701/R1134, text width 9071).
  Same axis as VIS p2 นิติกร; PTK's centred paragraph (indent 1701) is already ≈ there,
  so PTK barely moves, MY moves left ≈ 1 cm, VIS p1 settles onto it. Approver blocks keep
  each form's own place (only made internally aligned per D3).
- **D6 prefix default lives in ตั้งค่า:** the form starts every new case with the value
  set in ตั้งค่า (initially `ดปบ.ร.`); editing it on one form does not change the default.
  **Shared on cloud** (`settings/vis` with the approver names; Telegram diff on change,
  like the other shared values; `public/vis_settings.json` fallback gets `case_prefix`).
- **D7 make ตั้งค่า easier to read** — agreed layout (mockup 2026-12-17, with user edits):
  - Card 1 "ผู้เสนอรายงาน · เฉพาะเครื่องนี้": ชื่อ, ตำแหน่ง (select), เสนอผ่าน (ฝคต./ฝปป. select,
    replaces the radios).
  - Card 2 "ใช้ร่วมทุกเครื่อง" — **no** "แจ้ง Telegram" wording on screen (alerts still sent).
    - Section รถไทย · MY ผิดพิธีการ: ตัวย่อหน้าเลขแฟ้มคดี (D6); หน.ฝคต. name **+ position**;
      หน.ฝปป. name **+ position** — positions become editable shared values (today hard-coded
      in `page.js` ~520). `dept_abbr` must follow the ฝคต./ฝปป. choice, not the position text
      (the form's `approver_position` handler guesses it from "สืบสวน" today).
    - Section MY VIS (no "เรียงตามลำดับ…" note), order **นายด่าน → ผอ.สบศ. → หน.ฝบศ.2 → นิติกร**,
      name + position side by side.
  - Labels short, no trailing ":"; cloud status as a small pill on card 2 instead of the long
    amber bar; footer Template | บันทึก | ซ่อนตั้งค่า kept.
  Old panel (seen 2026-12-17 on
  kadee-offline): one long column, 13 inputs; three headings (ผู้เสนอ / ผู้อนุมัติ /
  MY VIS) give no hint which values are this-device-only (ผู้เสนอ, ฝคต./ฝปป. choice) and
  which are shared with every machine (approver names, VIS staff); approver positions are
  not shown; VIS rows ordered นายด่าน → ผอ. → หน.ฝบศ.2 → นิติกร (not the document's order);
  labels end in ":"; footer Template | บันทึก | ซ่อนตั้งค่า.
- **D4 typos (obvious, no question):** VIS p2 `ฝ่าบบริการ` → `ฝ่ายบริการ`;
  `ส่ง งานพรมแดนฯ` → `ส่งงานพรมแดนฯ`.
