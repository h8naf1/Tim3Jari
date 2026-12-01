# Desain UX & Wireframe Low-Fidelity: Penjadwal Cerdas Mahasiswa (PWA)

Dokumen ini memetakan **arsitektur informasi, alur utama pengguna (user flow), dan letak fitur kunci** pada 6 layar inti versi MVP (Tahap 1) dalam format *low-fidelity*, sebelum masuk ke pengembangan antarmuka akhir.

> **Acuan konsistensi:**
> - Perilaku produk, fitur MVP (`F1, F2, F4–F8`), dan rumus skor mengikuti [PRD Penjadwal Cerdas Mahasiswa](file:///c:/Users/iamhe/Downloads/PRD%20Penjadwal%20Cerdas%20Mahasiswa%20(versi%20demo).md).
> - Arsitektur PWA, mode demo luring, dan batas peran AI mengikuti [PTD-PWA.md](file:///c:/Users/iamhe/Downloads/PTD-PWA.md).
> - Struktur layar mobile satu tangan (`360–1023px`) dan prinsip konten mengikuti [DESIGN-PWA.md](file:///c:/Users/iamhe/Downloads/DESIGN-PWA.md).
> - **Preview visual & interaktif (grayscale low-fi):** buka [`wireframes/lowfi-wireframe.html`](../wireframes/lowfi-wireframe.html) di browser (mendukung mode *Board Overview* untuk screenshot/PDF dan mode *Klik Interaktif*).

---

## 1. Prinsip Desain UX

1. **Keputusan lebih dulu, alasan menyusul.** Pengguna langsung melihat status (*Aman*, *Bisa dengan syarat*, atau *Pertimbangkan ulang*) sebelum membaca detail angka.
2. **Pemisahan tegas antara Mesin Aturan dan AI.** Semua bentrok, skor `0–100`, dan status keputusan dihitung secara deterministik oleh mesin aturan. Konten AI (ekstraksi teks & penjelasan kalimat) selalu diberi label khusus (`Draf dari AI`, `Penjelasan AI`) dan dapat diabaikan atau diganti templat cadangan tanpa mengganggu alur.
3. **Pengguna memegang kendali penuh.** Hasil AI tidak pernah langsung masuk kalender—selalu berstatus **draf** sampai pengguna menekan tombol konfirmasi.
4. **Ergonomi satu tangan (*thumb zone*).** Navigasi utama (4 tab) dan aksi utama (*FAB `+`*, tombol konfirmasi *sticky*) berada di separuh bawah layar, dengan target sentuh minimal `44×44px` dan tanpa menu hamburger.
5. **Tidak bergantung pada warna saja.** Setiap tingkat beban dan bentrok selalu memadukan **ikon + teks label + pola visual** (garis putus-putus untuk draf, arsir diagonal untuk *Overload*).
6. **Tahan gangguan (*offline-first* demo).** Mode demo 3 persona berjalan lokal tanpa login dan tanpa jaringan; saat AI tidak tersedia, input manual dan templat penjelasan tetap bekerja.

---

## 2. Arsitektur Informasi & Navigasi

Aplikasi PWA mobile menggunakan struktur datar **4 tujuan utama di Bottom Navigation** + **1 FAB utama** di kanan bawah:

| Elemen Navigasi | Tujuan | Fitur PRD |
|---|---|---|
| Tab 1: **Kalender** (Beranda) | Ringkasan beban minggu, jadwal harian/mingguan, kaki status bentrok | `F1`, `F4`, Mode Demo |
| Tab 2: **Beban** | Heatmap 7 hari, skor mingguan, rincian komponen `R, J, M, Q` | `F5` |
| Tab 3: **Tugas** *(placeholder Tahap 2)* | Daftar deadline & pengingat (pada MVP menampilkan tugas contoh yang memengaruhi faktor `Q`) | `F10/F11` (Tahap 2) |
| Tab 4: **Profil** | Pengaturan kapasitas (`K`, jeda min, tidur min), zona waktu, privasi, pemilih persona | `F8` |
| **FAB `+`** (kanan bawah) | Pintu masuk cepat tambah kegiatan lewat kalimat (AI) atau formulir manual | `F2`, `F6` |

---

## 3. Alur Utama Pengguna (Main User Flow)

Skenario utama (demo 5 menit — Persona **Aktivis Berlapis** yang ditawari UKM kedua):

```mermaid
flowchart TD
    A["01. Kalender & Ringkasan<br/>(Lihat jadwal & status beban saat ini)"] -->|"Ketuk FAB (+)"| B["02. Input Bahasa Alami<br/>(Ketik 1 kalimat ajakan UKM)"]
    B -->|"AI mengekstrak JSON<br/>(Fallback: isi manual)"| B2["Pratinjau Draf dari AI<br/>(Periksa & lengkapi field kosong)"]
    B2 -->|"Ketuk 'Simulasikan dampaknya'"| C["03. Simulasi Before–After<br/>(Mesin aturan hitung bentrok 3 level & skor)"]
    C -->|"Ketuk 'Lihat kartu keputusan'"| D["04. Kartu Keputusan<br/>(Status + Alasan Angka + Penjelasan AI + Slot Alternatif)"]
    D -->|"Pilih slot alternatif"| C2["Hitung ulang instan<br/>(Draf bergeser ke slot baru)"]
    C2 --> D
    D -->|"Simpan ke kalender"| A2["01. Kalender Diperbarui<br/>(Draf menjadi acara aktif)"]
    D -->|"Batal"| A
    A -->|"Tab 'Beban'"| E["05. Heatmap Beban Minggu<br/>(Ketuk hari -> rincian R, J, M, Q)"]
    A -->|"Tab 'Profil'"| F["06. Profil Kapasitas<br/>(Ubah K / jeda -> skor terupdate otomatis)"]
```

---

## 4. Spesifikasi Wireframe Low-Fidelity (6 Layar Inti)

Setiap nomor `[1]`, `[2]`, dst. di bawah ini sesuai dengan **lencana anotasi** pada berkas visual [`wireframes/lowfi-wireframe.html`](../wireframes/lowfi-wireframe.html).

### Layar 01 — Kalender & Ringkasan (`F1`, `F4`, Mode Demo)
*Tujuan:* Memberi gambaran cepat kondisi jadwal dan beban minggu berjalan dalam sekali pandang.

| Anotasi | Letak & Elemen | Fitur & Fungsi UX |
|---|---|---|
| `[1]` | **Top Bar — Indikator Mode Demo & Sapaan** | Badge `Mode Demo: Aktivis Berlapis` (dapat diganti persona) + sapaan sesuai waktu dan ringkasan 1 kalimat. |
| `[2]` | **Deret Kartu Ringkasan (scroll horizontal)** | Pola angka besar + unit kecil: `64/100 (Padat)`, `12 jam kosong`, `2 hari padat`, `1 bentrok`. |
| `[3]` | **Segmented Control & Filter Berjumlah** | Pemilih tampilan `Hari \| Minggu \| Bulan` + tab filter cepat `Semua`, `Bentrok (1)`, `Padat (2)`, `Draf (0)`. |
| `[4]` | **Jalur 7 Hari + Chip Beban Mini** | Lingkaran tanggal (`Sen–Min`) dengan indikator skor/pita beban kecil di bawah tiap hari; tombol panah tersedia di samping gestur geser. |
| `[5]` | **Daftar/Timeline Kegiatan & Kaki Status Bentrok** | Blok kegiatan (garis tepi kiri sebagai penanda kategori), garis `waktu-sekarang`, dan **kaki status** (`[!] 1 bentrok lunak · Lihat detail`) agar peringatan langsung terlihat dan punya aksi. |
| `[6]` | **Bottom Nav (4 Tab) + FAB `+`** | Navigasi utama di *thumb zone*; FAB `+` menjadi pintu masuk tunggal untuk menambah/mengecek kegiatan baru. |

---

### Layar 02 — Input Bahasa Alami (`F2` — Peran AI #1)
*Tujuan:* Meminimalkan hambatan input manual (52,5% keraguan responden survei) dengan tetap menjaga kontrol dan privasi pengguna.

| Anotasi | Letak & Elemen | Fitur & Fungsi UX |
|---|---|---|
| `[1]` | **Header Sheet & Lencana AI** | Judul `Tambah kegiatan` disertai lencana `AI · Baru` + tombol tutup. |
| `[2]` | **Kolom Input Kalimat (min 16px) + Chip Contoh** | Pengguna mengetik 1 kalimat biasa (mis. *"Rapat UKM Selasa & Kamis jam 7 malam, 2 jam"*). Chip contoh mempermudah percobaan pertama dan *empty state*. |
| `[3]` | **Catatan Privasi Singkat** | Transparansi sebelum mengirim teks: hanya teks kalimat yang dikirim ke AI untuk ekstraksi, bukan seluruh kalender. |
| `[4]` | **Kartu "Draf dari AI" (tepi putus-putus)** | Menampilkan hasil ekstraksi terstruktur (judul, kategori, hari, jam, durasi). Field yang tidak yakin/kosong (mis. lokasi) ditandai `[Perlu konfirmasi]` agar AI tidak menebak. |
| `[5]` | **Aksi Bawah (Sticky)** | Tombol utama `Simulasikan dampaknya` + tombol sekunder `Isi / Ubah manual` (jalur cadangan bila AI gagal atau *offline*). |

---

### Layar 03 — Simulasi "Bagaimana Kalau" Before–After (`F4`, `F5`, `F6`)
*Tujuan:* Menjawab pertanyaan inti produk (*"kalau aku ambil ini, seberapa berat dampaknya?"*) tanpa mengubah kalender asli.

| Anotasi | Letak & Elemen | Fitur & Fungsi UX |
|---|---|---|
| `[1]` | **Status Draf** | Banner/badge `Status: Draf — belum mengubah kalender asli`. |
| `[2]` | **Kartu Perbandingan Skor Sebelum vs Sesudah** | Menampilkan delta secara eksplisit: Skor Mingguan `58 -> 66 (+8)` dan hari terdampak `Kamis 62 (Padat) -> 82 (Overload)` dengan pola arsir diagonal pada status *Overload*. |
| `[3]` | **Ringkasan Bentrok 3 Level (Mesin Aturan)** | Memisahkan **Bentrok Keras** (irisan jam), **Bentrok Lunak** (jeda `< 30 mnt` / potong tidur), dan **Tekanan Beban** (skor `≥ 75` / minggu rawan). |
| `[4]` | **Pratinjau Posisi Draf di Hari Terdampak** | Potongan timeline hari Kamis yang menampilkan blok draf bertepi putus-putus berdampingan dengan kegiatan eksisting + indikator jeda sempit (`10 mnt`). |
| `[5]` | **CTA Sticky** | Tombol utama `Lihat kartu keputusan` untuk masuk ke rekomendasi dan slot alternatif. |

---

### Layar 04 — Kartu Keputusan & Slot Alternatif (`F7` — Mesin Aturan + Peran AI #2)
*Tujuan:* Menyajikan keputusan yang dapat dijelaskan (*explainable*), disertai alternatif konkret dan opsi kalibrasi.

| Anotasi | Letak & Elemen | Fitur & Fungsi UX |
|---|---|---|
| `[1]` | **Wadah Keputusan (Atas Sheet 90%)** | Ikon + judul keputusan deterministik (`Bisa dengan syarat`), ringkasan 1 kalimat, dan label `Perkiraan`. |
| `[2]` | **Daftar Alasan Berbasis Angka (Mesin Aturan)** | Fakta numerik langsung dari `engine`: kenaikan skor `+8 poin`, Kamis `62 -> 82`, jeda `10 menit`. |
| `[3]` | **Blok "Penjelasan AI" (Terpisah)** | Ringkasan bahasa natural yang merangkai alasan mesin aturan tanpa menambah angka baru. Bila *offline*/gagal, otomatis tampil teks templat cadangan. |
| `[4]` | **Chip Slot Alternatif** | Opsi penggeseran jadwal (mis. `Rabu 16.00–18.00 · Skor 60 Aman`) yang bisa diketuk untuk melihat perubahan simulasi secara langsung. |
| `[5]` | **Tombol Kalibrasi Umpan Balik** | Kontrol `Terlalu ketat` / `Terlalu longgar` untuk menyesuaikan persepsi beban (sesuai PRD `F7`). |
| `[6]` | **Tombol Aksi Sticky** | Aksi utama `Pakai alternatif & Simpan`, opsi `Simpan apa adanya`, dan `Batal`. |

---

### Layar 05 — Beban Minggu & Heatmap (`F5`)
*Tujuan:* Memvisualisasikan kepadatan harian dan mingguan secara transparan hingga ke rumus faktor penyebabnya.

| Anotasi | Letak & Elemen | Fitur & Fungsi UX |
|---|---|---|
| `[1]` | **Kartu Skor Mingguan (`W`)** | Angka besar `64 dari 100` + label pita `Padat` + status kerawanan minggu. |
| `[2]` | **Heatmap 7 Hari (`Sen–Min`)** | 7 sel harian berisi skor angka + label teks singkat (`Ringan`, `Padat`, `Overload`). Sel *Overload* memakai pola arsir diagonal. |
| `[3]` | **Rincian Komponen Skor (`R, J, M, Q`)** | Muncul saat salah satu hari diketuk: menjabarkan Rasio Jam Aktif (`R`, bobot 70), Kerapatan Jeda (`J`, 10), Potong Istirahat (`M`, 10), dan Tekanan Deadline (`Q`, 10). |
| `[4]` | **Daftar Hari Perlu Perhatian** | Daftar ringkas hari dengan status *Padat* atau *Overload* beserta tautan langsung ke tampilan hari tersebut. |

---

### Layar 06 — Profil Kapasitas & Pengaturan (`F8`)
*Tujuan:* Memungkinkan personalisasi ambang batas beban agar skor relevan dengan kondisi masing-masing mahasiswa.

| Anotasi | Letak & Elemen | Fitur & Fungsi UX |
|---|---|---|
| `[1]` | **Pengatur Kapasitas Harian (`K`)** | Stepper/slider jam aktif per hari dengan nilai baku `8 jam` terlihat jelas (berdasarkan survei awal). |
| `[2]` | **Jeda Minimum & Tidur Minimum** | Pengatur jeda antar-kegiatan (baku `30 menit`), jam tidur minimal (baku `7 jam`), waktu transit (`30 menit`), dan zona waktu `WIB (Asia/Jakarta)`. |
| `[3]` | **Indikator Dampak Langsung** | Keterangan bahwa perubahan kapasitas langsung menghitung ulang seluruh skor hari di layar yang sama (`U8`). |
| `[4]` | **Mode Demo & Kontrol Privasi** | Pemilih cepat 3 persona demo, catatan transparansi privasi, dan tombol `Hapus semua data saya`. |

---

## 5. Keadaan Khusus (Edge Cases & Fallback UX)

| Keadaan | Penanganan pada Wireframe |
|---|---|
| **Luring (*Offline*)** | Banner tipis di bawah header: *"Kamu sedang luring. Kalender & simulasi tetap bisa dipakai."* Fitur ekstraksi AI nonaktif dengan tombol `Isi manual` aktif. |
| **AI Gagal / Timeout** | Layar tidak pernah kosong. Pada Layar 02 diarahkan ke form manual; pada Layar 04 blok `Penjelasan AI` menampilkan kalimat templat deterministik dari mesin aturan. |
| **Jadwal Kosong (*Empty State*)** | Menampilkan ilustrasi garis sederhana + pesan ajakan beserta chip contoh kalimat pertama. |
| **Bentrok Keras** | Kaki status dan kartu keputusan meminta konfirmasi eksplisit jika pengguna tetap memaksa menyimpan tanpa memilih slot alternatif. |
