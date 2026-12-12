# 🏫 KANSPIRA — Sistem Evaluasi & Aspirasi Kantin SMK Negeri 20 Jakarta

Aplikasi web interaktif & **Progressive Web App (PWA)** bergaya **Neo-Brutalism** yang dirancang untuk menjembatani suara siswa dan evaluasi pengelola kantin di **SMK Negeri 20 Jakarta**. Mengusung alur pengisian **3-Step Wizard**, **akses hibrida (tanpa login untuk siswa, proteksi PIN untuk guru)**, **sinkronisasi database Google Sheets lintas perangkat**, serta siap dikemas menjadi aplikasi Android (`.APK`).

---

## 🎯 Tujuan & Manfaat

* **Bagi Siswa:** Menyediakan ruang aspirasi bebas hambatan (*tanpa perlu membuat akun/login*) dengan alur pengisian singkat (< 30 detik), mendukung **Mode Anonim**, **Auto-Save Draf** otomatis jika tidak sengaja keluar, pilihan kartu selera visual, rating emoji, serta tombol keluhan siap ketuk (*quick-chips*).
* **Bagi Guru & Pembina Kantin:** Memantau indeks kepuasan secara *real-time* lintas perangkat (HP maupun Laptop/PC), melihat **Diagram Batang Indeks Kepuasan 1 Tahun**, menelusuri **Arsip per Bulan/Tahun**, mendapatkan **rekomendasi tindakan otomatis**, memverifikasi aspirasi, serta mengunduh **Laporan CSV** siap cetak di Excel.

---

## 📱 Dukungan Lintas Perangkat (Mobile, Desktop & `.APK`)

| Jalur Akses | Tampilan & Perangkat | Pengguna & Fungsi Utama |
| :--- | :--- | :--- |
| **1. Web Mobile** | *Mobile-First UI*, navigasi *hamburger drawer*, dan tab ringkas di Dashboard Guru (tanpa *scroll* panjang) | **Siswa** (mengisi aspirasi via QR Code / link) & **Guru** (memantau serta memverifikasi langsung dari HP). |
| **2. Web Desktop** | Tata letak *grid* multi-kolom dengan *top navbar* horizontal | **Guru & Pembina Kantin** (analisis mendalam grafik, KPI, arsip tahunan, dan ekspor laporan). |
| **3. Aplikasi Android (`.APK`)** | PWA (`manifest.json` + `sw.js`) yang dikemas via **PWABuilder** | Dapat diinstal langsung di HP Android siswa, guru, maupun perangkat stan survei kantin. |

---

## 🔐 Konsep Akses Hibrida

* **Siswa (Tanpa Login & Anonim):** Tidak memerlukan *username* atau *password*. Dilengkapi jeda pengiriman (*cooldown*) **30 detik** untuk mencegah *spam* berulang serta fitur **klik ulang untuk membatalkan pilihan** pada jurusan, emoji, dan waktu kejadian.
* **Guru & Pembina Kantin (Proteksi PIN):** Dashboard dilindungi **PIN 4 digit** *(PIN Default: `2020`)* dengan dukungan keypad sentuh maupun keyboard fisik.

---

## ✨ Fitur Utama

### 1. Beranda & Halaman Informasi (`index.html`, `faq.html`, `about.html`)
* **Beranda Neo-Brutalist:** Menampilkan *hero section*, ilustrasi vektor megafon aspirasi, pita *marquee*, dan 4 kartu alur singkat penggunaan (`01`–`04`).
* **Halaman FAQ (`faq.html`):** Pusat bantuan interaktif (*accordion*) seputar cara penggunaan dan privasi siswa.
* **Halaman Tentang (`about.html`):** Informasi aplikasi, platform, dan **versi aplikasi dinamis** yang dikendalikan langsung dari konstanta `APP_VERSION` di `app.js`.
* **Notifikasi Dynamic Island:** Notifikasi ringkas di tengah atas layar untuk *desktop* maupun *mobile*.

### 2. Ruang Aspirasi Siswa (`aspirasi.html`)
* **Langkah 1 — Profil & Peta Selera:**
  * Pemilihan 7 kompetensi keahlian SMKN 20 Jakarta (**AKL, MP, BD, BR, LPS, ML, dan RPL**).
  * Pemilihan kategori favorit berbasis kartu visual (*Makanan Berat, Jajanan/Snack, Minuman Segar, Makanan Sehat*).
* **Langkah 2 — Penilaian Cepat Berbasis Ekspresi (Emoji Rating):**
  * 5 tombol ekspresi interaktif (**😡 😕 😐 🙂 😍**) untuk 4 indikator utama: *Kebersihan & Higienitas*, *Keterjangkauan Harga*, *Cita Rasa & Variasi Menu*, dan *Kecepatan Layanan & Antrean*.
* **Langkah 3 — Kondisi Kantin, Waktu Kejadian & Usulan Menu:**
  * **Waktu Kejadian:** `Istirahat 1`, `Istirahat 2`, atau `Jam Pulang`.
  * **Keluhan Cepat (*Quick-Chips*):** *Kepadatan & Suhu* (`Panas / Gerah`, `Penuh banget`, `Kurang kursi`), *Fasilitas & Kebersihan* (`Tempatnya jadul`, `Meja kotor`, `Alat bersih-bersih kurang`), serta *Layanan & Menu* (`Antre lama`, `Menu itu-itu aja`, `Harga kemahalan`, `Request menu baru`).
  * **Usulan Menu Spesifik, Catatan & Mode Anonim** dengan **Auto-Save Draf** otomatis.

### 3. Dashboard Evaluasi Guru (`index.html#guru`)
* **Ringkasan KPI:** Total suara siswa, indeks kepuasan rata-rata, kategori terfavorit, dan aspek prioritas perbaikan berkode warna *(Hijau, Kuning, Merah)*.
* **Diagram Batang Indeks Kepuasan (1 Tahun):** Visualisasi skor rata-rata bulanan (`Jan`–`Des`) yang dapat diklik untuk langsung memfilter periode bulan tersebut.
* **Arsip Otomatis 30 Hari & Filter Periode:** Data berusia `<= 30 hari` tampil di daftar aktif agar hemat ruang; data `> 30 hari` masuk ke **Arsip** dan tetap dapat dicari berdasarkan **Tahun & Bulan** atau **Rekap 1 Tahun Penuh**.
* **Rekomendasi Evaluasi Otomatis:** Menganalisis indikator terendah dan kombinasi keluhan terbanyak untuk menghasilkan saran tindakan nyata.
* **Visualisasi Peta Selera, Menu Terbanyak, & Jam Sibuk.**
* **Feed Tindak Lanjut & Ekspor Laporan CSV:** Filter status/waktu/keluhan, tombol **"Tandai Sudah Dievaluasi"** (tersinkronisasi ke Google Sheets dengan stempel waktu verifikasi), serta **Ekspor CSV** rapi siap buka di Microsoft Excel (`sep=;`).

### 4. Layar Offline & Mode Maintenance (`offline.html`, `maintenance.html`)
* **Deteksi Koneksi Real-Time (`OFFLINE.EXE`):** Otomatis muncul di seluruh halaman ketika internet terputus, dilengkapi tombol **`🔄 Coba Lagi`** (jeda 3 detik) dan **`← Kembali ke Beranda`**.
* **Mode Maintenance (`MAINTENANCE_MODE`):** Cukup ubah `MAINTENANCE_MODE = true` di `app.js` untuk mengalihkan seluruh pengunjung ke halaman pemeliharaan.

---

## 🗺️ Alur Sistem (Flowchart)

```mermaid
flowchart TD
    Start(["Buka Aplikasi KANSPIRA (index.html)"]) --> Maint{"MAINTENANCE_MODE = true?"}
    Maint -->|"Ya"| MaintPage["Halaman Pemeliharaan (maintenance.html)"]
    Maint -->|"Tidak"| Net{"Ada Koneksi Internet?"}
    Net -->|"Tidak"| OfflineUI["Layar OFFLINE.EXE (Coba Lagi / Beranda)"]
    Net -->|"Ya"| Menu{"Pilih Tujuan"}

    Menu -->|"Isi Aspirasi (Siswa)"| Asp["Halaman Aspirasi (aspirasi.html)"]
    Asp --> Draft["Muat Draf Tersimpan & Cek Cooldown 30 Detik"]
    Draft --> Step1["Langkah 1: Pilih 7 Jurusan & Kategori Favorit"]
    Step1 --> Step2["Langkah 2: Rating Ekspresi 4 Indikator"]
    Step2 --> Step3["Langkah 3: Waktu, Keluhan, Usulan Menu & Mode Anonim"]
    Step3 --> Save[("Kirim ke Google Sheets + Simpan Lokal + Reset Draf")]
    Save --> Success(["Layar Konfirmasi Sukses"])

    Menu -->|"Dashboard Guru"| PinGate["Gerbang PIN 4 Digit (Default: 2020)"]
    PinGate --> CheckPin{"PIN Benar?"}
    CheckPin -->|"Salah"| PinErr["Pesan Error & Ulangi"]
    PinErr --> PinGate
    CheckPin -->|"Benar"| Dash["Dashboard Evaluasi Guru"]
    Dash --> Sync["Tarik Data Aktif & Arsip dari Google Sheets"]
    Sync --> Analytics["KPI, Diagram Batang 1 Tahun, Rekomendasi & Peta Selera"]
    Sync --> Feed["Feed Aspirasi: Filter Periode, Verifikasi & Ekspor CSV"]

    Menu -->|"FAQ"| Faq["Halaman FAQ (faq.html)"]
    Menu -->|"Tentang"| About["Halaman Tentang & Versi (about.html)"]
```

---

## 📂 Struktur Proyek

```text
evaluasi-kantin-smkn20/
├── index.html              # Beranda & Dashboard Evaluasi Guru
├── aspirasi.html           # Halaman Wizard 3 Langkah Aspirasi Siswa
├── faq.html                # Halaman FAQ
├── about.html              # Halaman Tentang & Versi Aplikasi
├── offline.html            # Halaman fallback saat offline
├── maintenance.html        # Halaman mode pemeliharaan
├── app.js                  # Logika utama, sinkronisasi Google Sheets, analitik & PWA
├── style.css               # Entry point CSS (@import modul)
├── css/
│   ├── base.css            # Variabel, reset, header & sidebar
│   ├── home.css            # Hero, ilustrasi SVG, 4 kartu langkah, marquee & footer
│   ├── aspirasi.css        # Gaya wizard 3 langkah & kartu sukses
│   ├── dashboard.css       # Gaya PIN gate, diagram batang, KPI & feed guru
│   ├── pages.css           # Gaya FAQ, Tentang, Offline/Maintenance & Dynamic Island toast
│   └── responsive.css      # Media queries mobile, tablet & desktop
├── manifest.json           # Konfigurasi PWA
├── sw.js                   # Service Worker (offline cache & network-first app.js)
├── icons/                  # Ikon PWA (icon.svg, icon-192.png, icon-512.png)
├── google-apps-script.gs   # Script backend Google Sheets (diabaikan oleh .gitignore)
└── .gitignore              # Mengabaikan google-apps-script.gs dari repositori
```

---

## 🚀 Cara Menjalankan & Menghubungkan Database

### A. Menjalankan Secara Lokal
1. Jalankan *local server* di folder proyek agar Service Worker dan navigasi berjalan normal:
   ```powershell
   python -m http.server 8080
   ```
2. Buka `http://localhost:8080` di peramban modern.
3. **Untuk Guru:** Klik **Dashboard Guru** di *navbar* / *sidebar* dan masukkan PIN **`2020`**.

### B. Menghubungkan Google Sheets (Sinkronisasi Lintas Perangkat)
1. Buat Google Spreadsheet baru → buka **Ekstensi → Apps Script**.
2. Tempel isi `google-apps-script.gs`, simpan, lalu **Deploy → New deployment → Web app** (*Execute as:* **Me**, *Who has access:* **Anyone**).
3. Tempel URL `/exec` ke konstanta `GAS_WEB_APP_URL` di `app.js`.

### C. Publikasi & Pengemasan `.APK`
1. *Push* proyek ke **GitHub** dan aktifkan **GitHub Pages** (atau **Vercel** / **Netlify**).
2. Masukkan URL publik `https://...` tersebut ke **PWABuilder.com** → pilih **Android** untuk menghasilkan file `.APK`.

---

## 🛠️ Teknologi yang Digunakan

* **HTML5:** Struktur semantik multi-halaman dan alur *3-step wizard*.
* **CSS3 Modular (Custom Properties, Flexbox, & Grid):** Desain *Neo-Brutalism mobile-first* yang dipecah rapi dalam folder `css/`.
* **Vanilla JavaScript (ES6+):** Manajemen *state*, *auto-save draft*, kalkulasi indeks kepuasan, diagram batang 12 bulan, arsip 30 hari, ekspor CSV Excel, dan deteksi offline.
* **Google Apps Script + Google Sheets:** Backend *serverless* gratis untuk sinkronisasi data siswa dan status verifikasi guru lintas perangkat.
* **PWA (`manifest.json` & `sw.js`):** Dukungan instalasi di *mobile*/*desktop* dan kesiapan pengemasan `.APK`.
