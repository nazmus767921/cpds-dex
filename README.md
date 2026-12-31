# CPDS DEX

**চন্দ্রপাড়া পাক দরবার শরীফ — অফলাইন রেকর্ড ও রিপোর্টিং সিস্টেম**  
*Offline-first Windows 10/11 Desktop Application for Personnel Information Management, Group Roster Administration, and Official Bengali PDF/Excel Reporting.*

---

## Overview

**CPDS DEX** is a 100% offline Windows desktop application built with **Electron**, **Next.js 16 (Standalone)**, and **embedded PGlite (PostgreSQL 17 WASM)**. It is designed for high-density administrative record keeping, bulk CSV/Excel ingestion, hierarchical group roster management, and pixel-accurate Bengali administrative reporting—with zero cloud hosting or external database setup required.

---

## Key Features

### Personnel Directory & Inline Dossier (`/people`)
- **High-Performance Virtualized Ledger:** Handles thousands of personnel records at 60 FPS using TanStack Virtual.
- **Inline Editing & Rapid Keyboard Navigation:** Zero-layout-shift inline cell editing, searchable Bengali/English combobox group assignment, interactive badge type selector, and `Alt+←` / `Alt+→` dossier stepping.
- **Strict Data Normalization:** Automatic alphanumeric code formatting (`[A-Z0-9]`), duplicate Ansar ID protection, and natural numeric-segment badge sorting (e.g. `১৬/২` before `১৬/১০`).
- **Dual-Cue Role & Badge Mapping:**
  - `উপ-প্রধান` → **সবুজ**
  - `সহকারী উপ-প্রধান` → **হলুদ**
  - `গ্রুপ লিডার` → **কমলা**
  - `সহকারী গ্রুপ লিডার` & `সাধারণ সদস্য` → **লাল**

### Group Administration & Roster Workspace (`/groups`)
- **Automated Leader-to-Group Sync:** Assigning the `গ্রুপ লিডার` designation automatically creates and orders the corresponding group.
- **Express On-Site Check-In:** Instant Ansar ID lookup with quick 6-field registration for new members.
- **Smart Badge Allocator:** Collision-proof sequential and paste-list badge assignment across active database records.
- **Drag-and-Drop Reordering:** Reorder roster members with row 1 automatically designated as `সহকারী গ্রুপ লিডার`.

### Official Bengali Report Centre (`/reports`)
- **4-Tier Combined Organizational Report:** Flat hierarchy (`উপ-প্রধান` → `সহকারী উপ-প্রধান` → `গ্রুপ লিডার` → globally badge-sorted members) with continuous serial numbering.
- **Leadership & Group Leaders Report:** 3-tier executive and leader roster export.
- **Individual & Bulk Group Reports:** Per-group PDF, multi-tab Excel workbook (`.xlsx`), and streaming ZIP archives (leader identifies the sheet/file without appearing as a roster row).
- **Pixel-Accurate A4 Printing:** 18 rows per page, locally bundled `Bornomala` Bengali fonts for deterministic conjunct (যুক্তবর্ণ) rendering, repeated headers, and native Electron PDF generation (no external Chromium required).
- **Badge Sequence Gap Audit:** Real-time detection of missing badge numbers with one-click copy and Excel export.
- **Immutable Report Snapshots (`/reports/history`):** Every export is stored as a deterministic JSON snapshot for exact historical reproduction.

### Offline Data, Import & Backup (`/imports`, `/settings`)
- **CSV & Excel Import Wizard:** Stream-aware import (up to 5 MB) with auto-column mapping, intra-batch duplicate detection, and chunked commits.
- **Embedded PostgreSQL (`PGlite`):** Stores all data locally in `%APPDATA%/CPDS DEX/pgdata` with zero external services.
- **Single-File Backup & Restore:** One-click `.cpds-backup.json` export, automatic shutdown backups in `Documents/CPDS Backups`, safe transactional restore, and new-cycle reset.
- **Bilingual UI (BN / EN):** Toggle interface chrome between Bengali and English while preserving official Bengali report typography and numerals.

### Automatic Updates via GitHub Releases
- Built-in `electron-updater` checks [GitHub Releases](https://github.com/nazmus767921/cpds-dex/releases) in the background when an internet connection is available (fails silently when offline).
- Downloads delta updates automatically, prompts the user to restart, saves an automatic shutdown backup, and installs the new version cleanly.
- Manual check available anytime via **Help → Check for Updates...** in the application menu.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Desktop Shell** | Electron 45, `electron-builder` (NSIS), `electron-updater` |
| **Framework** | Next.js 16 (App Router, Standalone, Cache Components / PPR), React 19 |
| **Database & ORM** | Embedded `@electric-sql/pglite` (PostgreSQL 17 WASM), Drizzle ORM |
| **UI & Styling** | Tailwind CSS v4, shadcn/ui (Base UI), Motion, TanStack Virtual, `@dnd-kit` |
| **Reporting** | Electron `printToPDF` Loopback Worker, ExcelJS, JSZip |
| **Validation & Testing** | Zod v4, Vitest, Playwright |

---

## Getting Started (Development)

### Prerequisites
- [Node.js](https://nodejs.org/) (v20 or v22+)
- [Bun](https://bun.sh/) (v1.2+)

### Setup & Run
```bash
# 1. Clone the repository
git clone https://github.com/nazmus767921/cpds-dex.git
cd cpds-dex

# 2. Install dependencies
bun install

# 3. Run web dev server (Next.js)
bun run dev

# Or run inside the Electron desktop shell (with dev server running)
bun run desktop:dev
```

### Useful Scripts
```bash
bun run typecheck       # TypeScript strict type check
bun run lint            # ESLint check
bun run test            # Run Vitest unit & integration test suite
bun run test:e2e        # Run Playwright end-to-end tests
bun run db:generate     # Generate Drizzle SQL migrations
bun run db:migrate      # Apply Drizzle migrations
bun run desktop:dist    # Build local Windows x64 NSIS installer (dist-desktop/)
bun run desktop:release # Build & publish Windows x64 release to GitHub Releases
```

---

## Releasing Updates (Auto-Update Workflow)

Users with CPDS DEX installed receive updates automatically from GitHub Releases.

### Option A — Automated via GitHub Actions (Recommended)
1. Bump `"version"` in `package.json` (e.g. `1.0.0` → `1.0.1`).
2. Commit the change, create a matching version tag, and push:
   ```bash
   git add package.json
   git commit -m "chore: release v1.0.1"
   git tag v1.0.1
   git push origin main --tags
   ```
3. The [Release Windows Desktop App](.github/workflows/release.yml) workflow builds the NSIS installer, `.blockmap`, and `latest.yml` on `windows-latest` and publishes them to GitHub Releases automatically.

### Option B — Publish Locally from Windows
1. Bump `"version"` in `package.json`.
2. Set a GitHub Personal Access Token (`repo` scope) in PowerShell:
   ```powershell
   $env:GH_TOKEN="ghp_your_token_here"
   ```
3. Run:
   ```bash
   bun run desktop:release
   ```

---

## Local Data Locations (Windows)

- **Database & Reports:** `%APPDATA%\CPDS DEX\` (`pgdata/`, `reports/`)
- **Automatic Backups:** `%USERPROFILE%\Documents\CPDS Backups\`

Uninstalling or updating the application preserves user data (`deleteAppDataOnUninstall: false`).
