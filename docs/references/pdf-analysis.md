# Reference PDF Visual Inspection & Layout Analysis

This document records the exact visual and structural analysis of the two official reference files located in `docs/references/`:
1. `docs/references/format.pdf` (Blank / Single Group format reference)
2. `docs/references/combined-report.pdf` (Populated 3-page Combined Report reference)

---

## 1. Document Dimensions & Page Setup

- **Orientation:** Portrait
- **Page Size:** Standard A4 (210mm x 297mm) / Portrait Letter
- **Margins:**
  - Top: ~12mm
  - Bottom: ~12mm
  - Left: ~12mm
  - Right: ~12mm
- **Color Profile:** Grayscale / Monochrome table borders with pure black Bengali typography.
- **Table Density:** 16 person record units per page.
  - Page 1: Serial 1 to 16
  - Page 2: Serial 17 to 32
  - Page 3: Serial 33 to 48

---

## 2. Header Architecture (Repeated on Every Page)

Each printed page reproduces the complete header block without abbreviation:

### Tier 1: Religious Invocation (শীর্ষ দোয়া/বাণী)
- Three invocations spaced across the page width:
  - **Left-aligned:** `ইয়া আল্লাহ্!`
  - **Center-aligned:** `ইয়া রাহমানু!!`
  - **Right-aligned:** `ইয়া রাহীম!!!`

### Tier 2: Document Title (মূল শিরোনাম)
- Centered, bold, prominent typography (~16-18pt):
  `বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা`

### Tier 3: Event & Institutional Metadata (অনুষ্ঠান ও বিভাগ সংক্রান্ত তথ্য)
- Horizontal 3-part layout immediately preceding the data table:
  - **Left:** `অনুষ্ঠানের নামঃ জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬` (বা কাস্টম অনুষ্ঠানের নাম)
  - **Center:** `বিভাগঃ খানায়ে তাবারক পরিবেশন মাঠ` (বা কাস্টম বিভাগ)
  - **Right:** `তারিখঃ` (তারিখের খালি জায়গা বা পূরণকৃত তারিখ)

---

## 3. Data Table Grid & Column Specification

The table uses a two-tier nested cell structure for each person record.
Total visual columns: 7 primary columns with sub-rows in columns 2 through 6.

| কলাম নং | ফিল্ড (উপরের উপ-সারি) | ফিল্ড (নিচের উপ-সারি) | অনুভূমিক সারিবদ্ধকরণ | বিস্তার (Rowspan/Colspan) |
|---|---|---|---|---|
| ১ | **ক্র. নং** | *(একই সেলে উল্লম্বভাবে কেন্দ্রস্থ)* | Center | Spans 2 sub-rows (rowspan=2) |
| ২ | **ব্যাজ নং** | **ধরন** (সবুজ/হলুদ/কমলা/লাল) | Center | Top: ব্যাজ নং, Bottom: ধরন |
| ৩ | **আইডি নং** | **কোড নং** | Center | Top: আইডি নং, Bottom: কোড নং |
| ৪ | **নাম** | **মোবাইল নং** | Center / Left-Center | Top: নাম, Bottom: মোবাইল নং |
| ৫ | **মাতা** | **পিতা** | Center / Left-Center | Top: মাতা, Bottom: পিতা |
| ৬ | **স্বাক্ষর** | **তারিখ** | Center | Top: স্বাক্ষর, Bottom: তারিখ |
| ৭ | **মন্তব্য** | *(একই সেলে উল্লম্বভাবে কেন্দ্রস্থ)* | Center | Spans 2 sub-rows (rowspan=2) |

---

## 4. Row Structure & Record Formatting

Each individual record occupies exactly **two line heights** within the grid:
- **Upper Line:** `ক্র. নং`, `ব্যাজ নং`, `আইডি নং`, `নাম`, `মাতা`, `স্বাক্ষর`, `মন্তব্য`
- **Lower Line:** `(ক্র. নং বিস্তার)`, `ধরন`, `কোড নং`, `মোবাইল নং`, `পিতা`, `তারিখ`, `(মন্তব্য বিস্তার)`

### Font & Typography Rules
- **Bengali Font:** Must use bundled font (`Noto Sans Bengali` or verified equivalent) to prevent glyph breakage in conjuncts (যুক্তবর্ণ) such as:
  - `ক্ষ` (ক-ষ), `জ্ঞ` (জ-ঞ), `চ্ছ` (চ-ছ), `ল্ল` (ল-ল), `স্থ` (স-থ), `হ্ম` (হ-ম)
- **Digits:** Bengali numerals (`১, ২, ৩... ১৬, ১৭... ৪৮`) for Serial Numbers (`ক্র. নং`).
- **Badge Numbers:** Retain exact entered format (e.g., `১৬`, `১৬-১`, `১৬-২`, `১৬/১` ... `১৬/১০`, `১৬/২৪৬`).
- **Identifiers:** Text preservation for `ARFD...`, `BDDHA...`, and mobile phone strings with hyphens/spaces.

---

## 5. Combined Report Hierarchy & Sort Rules (Verified against combined-report.pdf)

1. **উপ-প্রধান (সবুজ):**
   - Page 1, Row 1 (ক্র. নং ১): ব্যাজ নং `১৬`, ধরন `সবুজ`, নাম `নাহিদুল ইসলাম`.
2. **সহকারী উপ-প্রধান (হলুদ):**
   - Page 1, Row 2 (ক্র. নং ২): ব্যাজ নং `১৬-১`, ধরন `হলুদ`, পদবি অবস্থান ১.
   - Page 1, Row 3 (ক্র. নং ৩): ব্যাজ নং `১৬-২`, ধরন `হলুদ`, পদবি অবস্থান ২.
3. **গ্রুপ লিডারবৃন্দ (কমলা):**
   - Page 1, Row 4 to Row 16 (ক্র. নং ৪ to ১৬): ব্যাজ নং `১৬/১` থেকে `১৬/১৩`.
   - Page 2, Row 17 to Row 32 (ক্র. নং ১৭ to ৩২): ব্যাজ নং `১৬/১৪` থেকে `১৬/২৯`.
   - Page 3, Row 33 to Row 39 (ক্র. নং ৩৩ to ৩৯): ব্যাজ নং `১৬/৩০` থেকে `১৬/৩৫`, এবং `১৬/২৪৬`.
   - ক্রমধারা: প্রাকৃতিক সংখ্যাভিত্তিক সর্টিং (Natural numeric sort, যেমন `১৬/২` আগে আসবে `১৬/১০` এর)।
4. **সদস্যবৃন্দ (লাল) - সহকারী গ্রুপ লিডার ও সাধারণ গ্রুপ সদস্য একীভূত:**
   - Page 3, Row 40 to Row 48 (ক্র. নং ৪০ to ৪৮): ব্যাজ নং `১৬/৩৬` থেকে `১৬/৪৪`.
   - কোনো গ্রুপ শিরোনাম বা বিভাজন নেই; সম্পূর্ণ ফ্ল্যাট ও গ্লোবাল ব্যাজ নম্বর ভিত্তিক সর্ট।
5. **ধারাবাহিক ক্রমিক নং:**
   - পৃষ্ঠা পরিবর্তন হলেও ক্র. নং ১ থেকে শুরু হয়ে ৪৮ পর্যন্ত অবিচ্ছিন্নভাবে বজায় থাকে।

---

## 6. Footer & Signature Block

- **Location:** Bottom center of every page.
- **Text:** `উপ-প্রধান/সহকারী উপ-প্রধান`
- Spaced with adequate margin from the bottom table border to allow physical seal and signature.

---

## 7. Individual Group Report Differences (from format.pdf)

- **Sheet/File Identifier:** Leader Badge Segment + Normalized Leader Name (e.g. `16/2` + `Nazmus Sakib` => `2-nazmus_sakib`).
- **Group Leader Exclusion:** Group leader does **NOT** appear in the table body, header, or footer.
- **Roster Order:**
  - Row 1: সহকারী গ্রুপ লিডার (লাল)
  - Rows 2+: বাকি সাধারণ সদস্যরা ব্যাজ নম্বরের ঊর্ধ্বক্রমানুসারে (লাল).
- **Serial Numbers:** Each individual group report restarts Serial Number (`ক্র. নং`) from ১.
