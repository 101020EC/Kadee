# Grill 2026-12-04 — name prefix, month date picker, prefix highlight

Request: (1) title (MR. …) must never sit on a different line from the name in the reports;
(2) date fields after the PDF scan + the confirm-date popup open a month calendar on tap;
(3) highlight the applicant's title so staff check it (the PDF itself sometimes has the wrong title).

## Decisions
- P1 (no question needed): `person_name` keeps title + first word together with NBSP at generate
  time, like `keepPlateTogether` (`app/lib/keepTogether.js`). Covers MR./MRS./MS./MISS/
  นาย/นาง/นางสาว/เด็กชาย/เด็กหญิง. Thai titles are already glued without a space by upload.
- Dates are free text in Thai ("15 กรกฎาคม 2569"); the picker must read and write that same format.

- Q1: month calendar pops under the field on tap (‹ › months, พ.ศ. year, "วันนี้"); picking a day writes
  "15 กรกฎาคม 2569"; typing by hand still allowed. Same for import/due/return/doc dates + confirm popup.
- Q2: separate title box before the name (B), title text highlighted amber like A, typeable AND a
  dropdown list (MR./MRS./MS./MISS/นาย/นาง/นางสาว/เด็กชาย/เด็กหญิง), amber hint
  "ตรวจคำนำหน้าชื่อ". Q3: the whole title box is amber (not white with an amber chip).

## Built (local, verified on kadee-offline with legacy-python/8479.pdf)
- `app/lib/personTitle.js` split/join; form state `person_title` + `person_name`; joined in the
  generate payload. `keepTitleTogether` in `app/lib/keepTogether.js` → docx has "MRS. MUSALMAH".
- `app/components/ThaiDateInput.js` on import/due/return/doc dates + confirm popup.
- Not changed: VIS `receipt_date_th` (not in the request) — still a plain text box.
- Q4: amber only hugs the title text (chip inside a normal-coloured box with an amber border), not the whole box.
  Chip width measured from a hidden span (`app/components/PersonTitleInput.js`); Chrome's datalist arrow hidden because it ate the chip's width.
