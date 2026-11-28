# Brand Guidelines: Mini CTF Generatics (TDI HMIF)

Source of truth for visual tokens, typography, tactile controls, and Indonesian copywriting across all participant and host surfaces.

## 1. Visual Identity & Color Palette

Inspired by **TryHackMe** (deep slate-navy clarity + electric lime contrast), **Blooket** (3D tactile arcade keys), **Gimkit** (zero-friction lobby/mobile contrast), and **ZEP** (friendly pixel chibi space).

- **Canvas / Stage Background:** `#111827` (Deep Slate-Navy)
- **Elevated Surface:** `#161E2D` / `#1D273B` (Matte Slate, solid borders `rgba(255, 255, 255, 0.1)`)
- **High-Contrast Reading Card (Questions / Modals):** `#FFFFFF` with `#111827` ink (light reading card option) or `#1D273B` with `#F8FAFC` ink
- **Primary Action Accent (Electric Lime):** `#A3EA2A` (with `#111827` dark text and `#7AB818` 3D bottom lip)
- **Secondary Action Accent (Arcade Teal):** `#0BC2CF` (with `#082F36` dark text and `#08919C` 3D bottom lip)
- **Score & Podium Gold (Trophy Amber):** `#F59E0B`
- **Alert / Wrong Attempt (Coral Red):** `#EF4444`
- **Strictly Forbidden:** Violet, purple, or lavender gradients/glows, decorative dot/blueprint background grids, fake traffic-light terminal windows, and unfocused neon glows.

## 2. Typography & Numbers

- **UI & Headings (`--font-sans`):** `Plus Jakarta Sans` — clean, high legibility for Indonesian prose and headings (`text-wrap: balance`).
- **Timers, Scores, Codes (`--font-mono`):** `JetBrains Mono` with `font-variant-numeric: tabular-nums` so ticking clocks and animated scores never shift layout width.
- **Mobile Input Minimum:** All `<input>`, `<textarea>`, and `<select>` fields use at least `16px` font size on touch viewports to prevent iOS Safari zoom.

## 3. Tactile Arcade Controls & Motion

- **3D-Lipped Buttons:** Primary buttons carry a crisp `4px` darker bottom border (`arcade-btn`), compress `translateY(2px)` on `:active`, and use at least `44px` height for comfortable thumb taps.
- **Hover Gating:** Hover states live inside `@media (hover: hover) and (pointer: fine)` so touch taps never leave sticky hover states.
- **Restraint:** Prefer interruptible CSS transitions specifying exact properties (`transform`, `background-color`, `border-color`, `opacity`) instead of `transition: all`.

## 4. Indonesian Copywriting Voice (Anti AI-Slop)

- Write plain, energetic Bahasa Indonesia that first-year informatics students understand immediately without hacker clichés or English corporate/AI jargon.
- **Use:** *Peserta*, *Tantangan / Soal*, *Ruang Tunggu*, *Kotak Bonus*, *Kartu Aksi*, *Riwayat Juara*, *Masuk Ruang Tunggu*, *Kirim Jawaban*, *Kurang Tepat*.
- **Avoid:** *Nexus of Innovation*, *System Breach Failed*, *Survival Node Gauge*, *Hacking N01*, *Tervalidasi*, *Supply Crate*, *Deploy Skill*, *Unlocked*, and decorative emojis inside labels/buttons.
