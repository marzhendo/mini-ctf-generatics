# Spec: Mini CTF Generatics v2 — Anti-Slop Refactor, ChibiAvatar, Admin Gate & Permanent MatchArchive

## Problem Statement

1. **Kehilangan Data Pemenang & Klasemen Setelah Reset:** Setelah acara Mini CTF minggu lalu selesai, reset peserta menghapus seluruh rekaman **Participant**, **Submission**, dan pemenang karena belum ada mekanisme pengarsipan permanen. Divisi HCCB (PSDM) kini tidak bisa melihat riwayat Juara 1, 2, dan 3 maupun daftar klasemen akhir di web.
2. **UI/UX Terasa Generik (AI Slop) & Kurang Ramah Seluler:** Tampilan saat ini dipenuhi pola klise AI (latar titik-titik/grid tipis, jendela terminal palsu, efek glow dan status dot berkedip di mana-mana, serta jargon bahasa Inggris seperti *"System Breach Failed"*, *"Survival Node Gauge"*, *"Hacking N01"*). Selain itu, input di seluler berisiko memicu *auto-zoom* iOS jika ukuran font di bawah 16px dan opsi pilihan ganda perlu pengaman agar tidak kepencet saat menggulir layar.
3. **Kurang Personalisasi & Celah Akses Admin:** **Participant** baru masuk dengan teks nama polos tanpa karakter visual yang berkesan di **Lobby** maupun podium, sementara halaman panel **Host** (`/admin/dashboard` dan `/admin/manage`) belum dilindungi gerbang kode akses di sisi server.

## Solution

Merombak antarmuka dan mekanisme platform berdasarkan enam referensi aplikasi kuis/gamifikasi (*Gimkit*, *Blooket*, *Habitica*, *TryHackMe*, *Kahoot!*, *ZEP*), **GLOSSARY.md**, dan standar *mobile-native* + *anti-slop*:

1. **Identitas Visual & Copywriting Baru:** Menggunakan palet **Deep Slate-Navy** dipadukan aksen **Electric Lime / Teal** dan **Trophy Amber** (tanpa ungu/violet, tanpa grid dekoratif, tanpa terminal palsu), tombol taktil **3D-lipped arcade**, dan seluruh teks antarmuka dalam **Bahasa Indonesia kasual yang lugas**.
2. **Pemilih Karakter `ChibiAvatar`:** **Participant** memilih satu dari 8 karakter pixel-grid chibi beserta warna latar sebelum masuk ke **Lobby**, lalu tampil bersama karakter masing-masing di ruang kumpul **Lobby**, HUD arena, podium proyektor, dan **MatchArchive**.
3. **Pengaman Gameplay & Gerbang Admin:** Halaman dan aksi **Host** diproteksi `ADMIN_SECRET_PASSCODE` melalui sesi server HTTP-only cookie. Di seluler, soal pilihan ganda memakai pola pilih-lalu-konfirmasi (*"Kirim Jawaban"*) untuk melindungi aturan *One-Shot*, dengan input ≥ 16px, target sentuh ≥ 44px, dan `100dvh`.
4. **Arsip Permanen & Hall of Fame (`/history`):** Setiap **MatchSession** yang direset otomatis diarsipkan ke penyimpanan **MatchArchive** permanen sebelum data arena dibersihkan, ditambah halaman publik `/history` (podium Juara 1–3, klasemen lengkap, tombol Export CSV) serta form input arsip manual di panel **Host** agar data juara acara minggu lalu bisa langsung didokumentasikan untuk HCCB (PSDM).

## User Stories

1. As a **Participant**, I want to enter my name and pick a **ChibiAvatar** (and background color) on a single compact screen, so that I can join the competition quickly with a memorable personal character.
2. As a **Participant**, I want to see my **ChibiAvatar** alongside other waiting participants in the **Lobby** and be able to switch my character before the **Host** starts, so that waiting feels lively like a shared game room.
3. As a **Participant**, I want clear Indonesian prompts without intimidating hacker jargon, so that I can focus on answering questions rather than decoding UI labels.
4. As a mobile **Participant**, I want text inputs at least 16px tall, thumb-friendly 44px+ buttons with tactile 3D press feedback, and a viewport that fits without accidental zoom or scroll hijacking, so that playing on a phone feels native.
5. As a **Participant** answering a multiple-choice **Challenge**, I want tapping one of the 4 colored choice cards to select it first before I confirm with *"Kirim Jawaban"*, so that an accidental scroll tap never wastes my single **One-Shot Submission** attempt.
6. As a **Participant** claiming a **BonusBox**, I want to choose one of 4 clear **ActionCard** powers and select from top rivals showing their **ChibiAvatar** and rank, so that tactical interactions are fun and easy to read on a small screen.
7. As a **Participant** who revisits `/arena` while a **MatchSession** is waiting or after my session was cleared by a reset, I want the app to smoothly return me to the **Lobby** or registration screen, so that I never get stuck on a broken screen.
8. As a **Host**, I want `/admin/dashboard` and `/admin/manage` protected by a server-verified passcode gate, so that participants cannot open host controls or projector tools from their phones.
9. As a **Host** managing the stage projector, I want the leaderboard, podium, streak banner, and question analysis views to display each **Participant**'s **ChibiAvatar** and rank progress cleanly in high-contrast Slate-Navy colors, so that everyone in the auditorium can follow the race effortlessly.
10. As a **Host** resetting a **MatchSession** after an event ends, I want the system to automatically save a **MatchArchive** snapshot (title, date, duration, Juara 1–3, and full standings) before clearing the active roster, so that winner history is never accidentally lost again.
11. As a **Host** who needs to record past results (such as last week's event before this feature existed), I want a manual archive form inside the admin panel to enter or edit an event's title, date, and Top 3 / standings, so that past winners appear officially on the web.
12. As a member of **HCCB (PSDM)** or a **Participant**, I want a public read-only `/history` Hall of Fame page showing Juara 1, 2, and 3 podiums, full standings per archived event, and a one-click CSV export, so that competition records are always accessible for reporting.

## Implementation Decisions

- **Design Tokens & Visual System:**
  - Adopt a hybrid **Deep Slate-Navy** (`#111827` / `#161E2D`) base with crisp high-contrast **Challenge** cards, **Electric Lime** (`#A3EA2A`) / **Cyan-Teal** (`#0BC2CF`) action accents, **Amber** (`#F59E0B`) for podium/scores, and **Coral Red** (`#EF4444`) for wrong answers. Zero violet/lavender, zero dot-grid backgrounds, zero fake traffic-light terminal chrome, and strict restraint on glow/pulsing indicators.
  - Enforce mobile-native CSS baseline globally: `100dvh` app containers, `viewport-fit=cover` with `env(safe-area-inset-*)`, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, `16px` minimum input font size, `44px` minimum tap targets, and hover rules gated behind `@media (hover: hover) and (pointer: fine)`.
- **ChibiAvatar Module:**
  - Build 8 crisp pixel-grid SVG characters (`shape-rendering="crispEdges"`) paired with selectable accent background swatches. Persist `avatar_id` and `avatar_color` on the `users` table (plus `mockDb` fallback) and pass them across registration, avatar update in **Lobby**, leaderboard rows, podium cards, target selectors, and **MatchArchive** snapshots.
- **Admin Passcode Session Contract:**
  - Verify submitted passcode against `ADMIN_SECRET_PASSCODE` on the server and issue an HMAC-signed HTTP-only session cookie (`SameSite=Lax`, `HttpOnly`). Guard both admin UI routes and all admin-privileged server actions (`updateEventState`, `resetTournament`, `triggerBonusBox`, challenge CRUD, archive mutations).
- **Arena Gameplay & Safety Contract:**
  - Preserve strict server-side One-Shot **Submission** checks, sequential progression (1 through 10), case-insensitive flag normalization, and streak bonus multipliers (4x = +25%, ≥5x = +50%).
  - Update multiple-choice interaction to a two-step select-then-confirm pattern (`selectedOption` → *"Kirim Jawaban"* button).
  - Verify **Participant** identity against server state on **Lobby** and **Arena** load so stale local sessions from wiped matches redirect cleanly back to `/`.
- **MatchArchive Storage & Auto-Archive Policy:**
  - Add a `match_archives` persistence store (`id`, `event_title`, `event_date`, `duration_minutes`, `total_participants`, `standings` JSONB containing rank, name, avatar_id, avatar_color, score, correct_count, wrong_count, finished, `created_at`).
  - Refactor `resetTournament` so that whenever active **Participant** records exist, a complete **MatchArchive** snapshot is captured and stored before deleting `submissions`, `battle_events`, `user_skills`, and `users` (with an explicit opt-in flag `skipArchive` only for test runs).
  - Provide public read-only `getMatchArchives` and admin-only `saveManualArchive` / `deleteMatchArchive` server actions, plus client-side RFC-4180 CSV download on `/history` and `/admin/manage`.

```sql
-- Schema shape for permanent archive & avatar identity
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS avatar_id TEXT NOT NULL DEFAULT 'kucing-hoodie',
  ADD COLUMN IF NOT EXISTS avatar_color TEXT NOT NULL DEFAULT '#0BC2CF';

CREATE TABLE IF NOT EXISTS match_archives (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_title TEXT NOT NULL,
  event_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  total_participants INTEGER NOT NULL DEFAULT 0,
  standings JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_manual BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

## Testing Decisions

Testing targets only external behavior through two high-level seams, avoiding assertions on internal component state or CSS class names:

1. **Server Action Integration Seam:**
   - Exercise complete flows end-to-end through server action entry points (`registerUser` with `avatarId` & `avatarColor`, `updateParticipantAvatar`, `verifyAdminPasscode` + rejecting unauthorized admin mutations, `submitFlag` one-shot & streak invariants, `resetTournament` auto-creating a `match_archives` record before wiping active tables, and `saveManualArchive` + `getMatchArchives`).
   - Prior art: existing automated E2E invariant suites under `scripts/test-e2e-*.ts`.
2. **Browser E2E & Responsive Seam:**
   - Walk the full user and **Host** journeys in a headless/real browser at mobile (`390px`) and projector (`1440px`) viewports:
     - Join on `/` with name + **ChibiAvatar** → wait & switch avatar in `/lobby` → unlock admin at `/admin/manage` → start **MatchSession** → complete **Challenge** prompts on `/arena` (verifying select-then-confirm multiple choice, ≥16px inputs, ≥44px buttons) → trigger **BonusBox** & **ActionCard** → reset match with auto-archive → verify Juara 1–3 appear publicly on `/history` and export cleanly to CSV.

## Out of Scope

- Multi-room concurrent **MatchSession** hosting (the platform intentionally operates one active global room at a time for an auditorium stage).
- Custom user-uploaded PNG/photo avatars (only the 8 built-in pixel **ChibiAvatar** presets + color swatches are supported to guarantee fast load times and consistent visual craft).
- External OAuth/email login for **Participant** accounts (zero-friction open name + **ChibiAvatar** join remains core).
- Recovering last week's deleted Supabase rows directly from the Free-Plan database (last week's winners will be recorded via the new Manual Archive admin form).

## Further Notes

- Visual references distilled from browser inspection of **Gimkit**, **Blooket**, **Habitica**, **TryHackMe**, **Kahoot!**, and **ZEP**.
- Domain terminology across all code, UI copy, and specs must strictly follow **GLOSSARY.md**.
