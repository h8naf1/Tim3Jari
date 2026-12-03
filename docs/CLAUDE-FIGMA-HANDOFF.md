# Panduan Handoff untuk Claude Code: Konversi Code ke Desain Figma

Dokumen ini disiapkan khusus sebagai konteks kerja untuk **Claude Code** (yang terhubung ke **Figma MCP Server** `https://mcp.figma.com/mcp`) agar proses konversi aplikasi web Next.js **Penjadwal Cerdas Mahasiswa** menjadi desain/wireframe editable di Figma berjalan akurat, rapi, dan lengkap di seluruh alur.

---

## 1. Konteks Proyek & Cara Menjalankan Lokal

* **Nama produk:** Penjadwal Cerdas Mahasiswa (PWA)
* **Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, **HeroUI v3** (`@heroui/react`, `@heroui/styles`), `lucide-react`
* **Lokasi proyek:** `c:\Users\iamhe\Tim3Jari`
* **Menjalankan dev server lokal (Windows PowerShell):**
  ```powershell
  npm.cmd run dev
  ```
  *(Gunakan `npm.cmd` bila PowerShell memblokir `npm.ps1`.)*
* **URL lokal:** `http://localhost:3000`
* **Aturan penting:** Jangan mengubah logika bisnis pada mesin aturan (`src/lib/engine/`) atau kontrak API (`src/app/api/`) selama proses capture ke Figma.

---

## 2. Peta File UI & Sistem Desain

| Area | Path File | Isi |
|---|---|---|
| Token CSS & pola visual | `src/app/globals.css` | `@import "@heroui/styles"`, token Serene Sky-Glass, pola arsir *Overload*, *nested radius*, interaksi hover |
| Font & Metadata | `src/app/layout.tsx` | **Plus Jakarta Sans** (`400, 500, 600, 700` dengan `tabular-nums`) + **IBM Plex Mono** (`400, 500`, khusus laci rumus) |
| Primitif UI & HeroUI v3 | `src/ui/` (`AppButton.tsx`, `GlassCard.tsx`, `SegmentedTabs.tsx`, `SheetModal.tsx`, `StatusBadges.tsx`, `SwitchToggle.tsx`, `index.ts`) | Wrapper konsisten untuk **HeroUI v3** (`Button`, `Tabs`, `Chip`, `Switch`) + `GlassCard`, `SheetModal`, `HatchedProgressBar`, `CategoryPill`, `LoadBadge`, `AITag` |
| Shell & Navigasi | `src/components/PlannerApp.tsx` + `src/components/layout/` (`DesktopSidebar.tsx`, `MobileHeader.tsx`, `FloatingDock.tsx`, `ToastBanner.tsx`) | Orkestrasi state aplikasi, Sidebar desktop `264px` (`≥1024px`), *Light Liquid Glass Floating Dock* + tombol `+` (`<1024px`), toast & banner PWA |
| Sub-komponen Kalender | `src/components/calendar/` (`WeeklyLoadHero.tsx`, `ProactiveDeadlineBanner.tsx`, `event-outline.ts`) | Kartu hero skor mingguan + 3 mini-tile, banner pengingat proaktif `<48 jam`, logika tepi semantik acara |
| Halaman Kalender | `src/views/CalendarPage.tsx` | Hero beban, segmen `Hari / Minggu / Bulan` (`SegmentedTabs`), *Schedule Rail* + *Gap Ruler*, panel samping desktop |
| Halaman Analisis Beban | `src/views/WorkloadPage.tsx` | Sub-tab `Minggu ini` (Heatmap 7 hari, `R/J/M/Q`, Profil Organisasi, Riwayat), `Semester` (16 minggu), `Review` |
| Halaman Tugas & Deadline | `src/views/TasksPage.tsx` | Peringatan proaktif `<48 jam`, daftar tugas, pemecahan sub-tugas AI & *auto time-blocking* |
| Halaman Profil Kapasitas | `src/views/ProfilePage.tsx` | Pengatur kapasitas harian `K`, jeda minimum, tidur minimum, sinkron Google Calendar (`SwitchToggle`), privasi |
| Modal & Bottom Sheet | `src/components/modals/` (`AddActivitySheet.tsx`, `DecisionSheet.tsx`, `EventDetailSheet.tsx`, `ImportScheduleSheet.tsx`) | Semua modal memakai `SheetModal` terpadu (AI/WA/Manual, Kartu Keputusan, Detail/Edit Acara, Impor KRS/`.ics`) |

---

## 3. Token Desain Normatif (Acuan Figma Variables & Styles)

Jika Claude membuat *Figma Variables / Styles* (atau merapikan hasil `generate_figma_design` lewat `use_figma`), gunakan nilai persis berikut:

### Warna & Material (Serene Sky-Glass — Berakar dari `DESIGN-PWA.md` + Apple Liquid Glass)
* **Kanvas Atmosfer & Frosted Glass:**
  * Page Background: `#DCE5F0` dengan pencahayaan daylight sky-mist lembut (`#E8EFF7` → `#DCE6F2`, lift `#B6D4F8`/`#C4E4E0`) agar efek kaca *frosted* terlihat nyata dan halus.
  * Primary Glass Card (`.glass-card`): `linear-gradient(155deg, rgba(255,255,255,0.72), rgba(255,255,255,0.48))` + `backdrop-filter: blur(24px) saturate(185%)` + border putih spekular `rgba(255,255,255,0.78)`.
  * Subtle Inner Glass (`.glass-subtle`): `rgba(255,255,255,0.48)` + `blur(12px)` + border `rgba(255,255,255,0.72)`.
  * Segmented Control Track (`.glass-track`): `rgba(19,27,42,0.065)` + pil aktif putih kaca `rgba(255,255,255,0.95)` + teks `#131B2A` (bukan hitam pekat).
  * Floating Light Liquid Glass Dock (`.glass-dock` — khusus Mobile/Tablet `<1024px`): `linear-gradient(155deg, rgba(255,255,255,0.82), rgba(242,247,255,0.66))` + `blur(28px) saturate(200%)` + rim putih `rgba(255,255,255,0.92)`. Tab aktif memakai pil biru lembut `#DCE7FC` + teks `#13317D`; tombol `+` di sebelahnya memakai aksen utama `#2457D6`.
  * Bar Progres Utama (`HatchedProgressBar`): satu jalur utuh berarsir diagonal (tanpa potongan/celah) dengan isi utama **Biru Merek `#2457D6`** saat beban Ringan (`0–49`), Amber `#B4690E` saat Padat (`50–74`), dan Merah `#C9342B` saat Overload (`≥75`), lengkap dengan garis ambang `50` & `75`.
* **Satu Aksen Merek Utama (Seragam di Seluruh Layar — tanpa bentrok Hitam vs Biru):**
  * Brand Primary: `#2457D6` (hover `#1C48B8`) — dipakai untuk **seluruh** tombol CTA utama, lingkaran hari terpilih, ikon aplikasi (`/icon.svg`), fokus, dan tautan.
  * Primary Container: `#DCE7FC` / Ink `#13317D` — dipakai untuk item navigasi aktif sidebar desktop, filter aktif, dan sorotan hari terpilih.
* **Teks (3 peran, WCAG AA ≥ 5,2:1):**
  * Primary: `#131B2A` · Secondary: `#445066` · Muted / Meta: `#5B677D`
* **AI (Ungu hanya untuk AI, sesuai `DESIGN-PWA.md`):**
  * AI Accent `#6740D0` · AI Surface `rgba(239,233,253,0.78)` · Border `rgba(103,64,208,0.2)` · Ink `#35208A`
* **Status Semantik (selalu berpasangan ikon + teks):**
  * Ringan / Aman: `#1E7A4F` · bg `#E3F3EA` · ink `#124D31`
  * Padat / Bisa dengan syarat: `#9A5B00` · bg `#FFF0D1` · ink `#5C3700`
  * Overload / Pertimbangkan ulang / Bentrok keras: `#B3261E` · bg `#FBE4E1` · ink `#7A1812` (+ pola arsir diagonal untuk sel *Overload*)
  * Bar Progres Berarsir (`.hatch-track`): bar terisi solid semantik + sisa kapasitas berarsir diagonal `rgba(19,27,42,0.1)`
  * Garis waktu sekarang: `#C2410C`
* **Penanda Kategori (titik 6px & garis kiri 3px):**
  * Kuliah `#2F6DB5` · Organisasi `#C2570C` · Kerja `#0F766E` · Pribadi `#6B7A2A` · Tugas `#B83280`

### Tipografi & Radius
* **Interface & Body Font (Terpadu):** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`) untuk seluruh UI, judul, teks isi, tanggal, jam, dan angka KPI (`font-variant-numeric: tabular-nums`). Angka hero beban: `44px–52px` `font-semibold tracking-[-0.03em]`. Ukuran teks minimum di seluruh aplikasi `12px` (`text-xs`).
* **Formula Inspection Font (Khusus):** `IBM Plex Mono` (`400`, `500`) **hanya** digunakan di dalam laci rumus yang dapat dibuka-tutup (`Cara hitung` dan `Lihat rincian rumus (R, J, M, Q)` pada tab Beban).
* **Nested Radius (iOS Minimalis):**
  * Modal / Dialog: `24px` (Bottom Sheet mobile: top `28px` + grabber bar)
  * Hero Glass Card: `24px` · Standard Glass Card: `20px`
  * Inner Glass Tile / Event Card: `14px–16px`
  * Input / Sidebar Nav Row: `12px`
  * Pill CTA / Segmented Control / Filter Chip / Floating Dock / Badge: `9999px` (`rounded-full`)
* **Ikon:** `Lucide`, ukuran standar `16px`, ketebalan `1.5px`, tanpa emoji.

---

## 4. Daftar Layar & State yang Perlu Di-capture ke Figma

Gunakan dua viewport utama sesuai target produk:
* **Mobile PWA (Utama):** `390 × 844`
* **Desktop Web:** `1440 × 900`

### Urutan Frame & Cara Memicu State-nya di `http://localhost:3000`

| # | Nama Frame di Figma | Tab / Aksi Pemicu di Aplikasi | Catatan Penting untuk Capture |
|---|---|---|---|
| `01` | `01-Kalender-Hari` | Buka `/` → pilih hari **Kamis (3 Des)** | Menampilkan KPI 4 metrik, *Schedule Rail* + **Gap Ruler** antar-kegiatan, dan panel peta beban (desktop) |
| `02` | `02-Kalender-Minggu` | Di Kalender → klik segmen **Minggu** | Menampilkan agenda per hari dalam grid |
| `03` | `03-Kalender-Bulan` | Di Kalender → klik segmen **Bulan** | Menampilkan grid kalender Desember 2026 bertitik kategori |
| `04` | `04-Modal-Tambah-Kalimat` | Klik **Tambah kegiatan** (atau FAB `+`) → ketik `"Rapat UKM Selasa dan Kamis jam 7 malam, 2 jam"` → klik **Susun draf dari kalimat** | Capture saat kartu **Draf AI** (border putus-putus) muncul |
| `05` | `05-Modal-Tambah-WhatsApp` | Di modal Tambah → pindah ke tab **Tempel WA** | Menampilkan alur tempel pesan ajakan WhatsApp + catatan mitigasi data |
| `06` | `06-Kartu-Keputusan` | Dari Draf AI di atas → klik **Cek dampak di jadwal** | **Layar inti produk:** status *Bisa dengan syarat*, perbandingan *before–after*, alasan angka, blok *Penjelasan AI*, chip *Slot alternatif*, tombol kalibrasi |
| `07` | `07-Modal-Detail-Acara` | Di Kalender → klik salah satu acara (mis. *Rapat Divisi Acara Himpunan*) | Menampilkan rincian acara, status bentrok, dan tombol Ubah / Hapus |
| `08` | `08-Modal-Impor-Jadwal` | Klik tombol **KRS / .ics** di sidebar atau Kalender | Menampilkan tab *Screenshot KRS* & *Berkas .ics* |
| `09` | `09-Beban-Minggu-Ini` | Pindah ke tab **Beban** → sub-tab **Minggu ini** | Menampilkan Skor mingguan, Heatmap 7 hari (arsir *Overload*), rincian `R/J/M/Q`, Profil Organisasi |
| `10` | `10-Beban-Peta-Semester` | Di tab **Beban** → sub-tab **Semester** | Menampilkan grid 16 minggu (UTS, UAS, fase puncak) + detail minggu terpilih |
| `11` | `11-Beban-Review-Mingguan` | Di tab **Beban** → sub-tab **Review** → hapus centang 3 acara | Menampilkan persentase realisasi, **Ringkasan AI**, dan kartu usulan kalibrasi kapasitas |
| `12` | `12-Tugas-dan-Deadline` | Pindah ke tab **Tugas** → klik **Pecah jadi sub-tugas dengan AI** pada 1 tugas | Menampilkan peringatan proaktif `<48 jam` + daftar sub-tugas perkiraan + tombol *time-blocking* |
| `13` | `13-Profil-Kapasitas` | Pindah ke tab **Profil** | Menampilkan pengaturan kapasitas `K`, jeda, tidur, koneksi Google Calendar, impor jadwal, dan privasi |

---

## 5. Struktur Page yang Disarankan di File Figma

```text
📄 00 — Design Tokens (Colors, Typography, Radius, Components)
📄 01 — Mobile PWA (390px) — Alur Utama (Frame 01–13 berjajar + panah alur)
📄 02 — Desktop Web (1440px) — Alur Utama (Frame 01–13 berjajar)
📄 03 — Wireframe Low-Fi (Opsional: duplikat frame dalam grayscale untuk proposal)
```

---

## 6. Prompt Siap Pakai untuk Claude Code

Salin-tempel salah satu prompt berikut saat menjalankan Claude Code di direktori `c:\Users\iamhe\Tim3Jari`:

### A. Uji Coba 1 Frame Dulu (Homepage Kalender)
> Baca `docs/CLAUDE-FIGMA-HANDOFF.md`. Pastikan dev server Next.js berjalan di `http://localhost:3000`. Gunakan Figma MCP (`generate_figma_design`) untuk meng-capture **1 frame saja dulu**: tampilan utama Kalender (`01-Kalender-Hari`, hari Kamis 3 Des) pada viewport **Mobile 390×844** ke draft Figma baru bernama **"Penjadwal Cerdas Mahasiswa"**. Pastikan font Plus Jakarta Sans & IBM Plex Mono sudah selesai dimuat sebelum capture, lalu kirimkan link frame Figma-nya.

### B. Capture Alur Inti Lengkap (Mobile 390px)
> Baca `docs/CLAUDE-FIGMA-HANDOFF.md`. Jalankan capture ke file Figma **"Penjadwal Cerdas Mahasiswa"** di page `01 — Mobile PWA (390px)` untuk 6 frame alur inti secara berurutan (jarak horizontal `80px` antar frame):
> 1. `01-Kalender-Hari` (pilih Kamis 3 Des)
> 2. `04-Modal-Tambah-Kalimat` (dengan input `"Rapat UKM Selasa dan Kamis jam 7 malam, 2 jam"` sudah diekstrak menjadi Draf AI)
> 3. `06-Kartu-Keputusan` (hasil cek dampak dari draf di atas)
> 4. `09-Beban-Minggu-Ini`
> 5. `12-Tugas-dan-Deadline` (dengan 1 tugas sudah dipecah jadi sub-tugas)
> 6. `13-Profil-Kapasitas`
>
> Gunakan Auto Layout yang rapi dan pertahankan penamaan frame sesuai tabel di dokumen.

### C. Capture Versi Desktop Web (1440px)
> Baca `docs/CLAUDE-FIGMA-HANDOFF.md`. Capture layar utama pada viewport **Desktop `1440×900`** ke page `02 — Desktop Web (1440px)` di file Figma yang sama: `01-Kalender-Hari`, `06-Kartu-Keputusan`, `09-Beban-Minggu-Ini`, `10-Beban-Peta-Semester`, `11-Beban-Review-Mingguan`, `12-Tugas-dan-Deadline`, dan `13-Profil-Kapasitas`.

---

## 7. Checklist Sebelum Capture
* [ ] Server `http://localhost:3000` merespons `HTTP 200` tanpa error konsol.
* [ ] Tunggu `document.fonts.ready` agar **Plus Jakarta Sans** dan **IBM Plex Mono** ter-render penuh (bukan fallback font sistem).
* [ ] Untuk capture modal (`04`, `05`, `06`, `07`, `08`), tunggu animasi `sheetEnter` (`280ms`) selesai sepenuhnya sebelum snapshot diambil.
* [ ] Pastikan tidak ada perubahan kode permanen di repositori (jika menyuntikkan skrip capture sementara, bersihkan kembali setelah selesai).
