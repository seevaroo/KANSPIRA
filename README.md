# 🏫 Sistem Evaluasi & Aspirasi Kantin — SMK Negeri 20 Jakarta

Aplikasi web interaktif berbasis **HTML, CSS, dan JavaScript** yang dirancang untuk menjembatani suara siswa dan evaluasi pengelola kantin di **SMK Negeri 20 Jakarta**. Mengusung pendekatan **antarmuka bertahap (3-Step Wizard)**, **akses hibrida (tanpa login untuk siswa, proteksi PIN untuk guru)**, serta desain **responsif lintas perangkat (Mobile, Desktop, & siap `.APK`)**.

## 🎯 Tujuan & Manfaat

* **Bagi Siswa:** Menyediakan ruang aspirasi bebas hambatan (*tanpa perlu membuat akun/login*) dengan alur pengisian singkat (kurang dari 30 detik), mendukung mode anonim, pilihan kartu selera visual, serta tombol keluhan siap ketuk (*quick-chips*) yang sesuai dengan kondisi nyata di kantin sekolah.

* **Bagi Guru & Pembina Kantin:** Memudahkan pemetaan selera makanan siswa SMKN 20 Jakarta, memantau indeks kepuasan secara *real-time* baik dari **HP (Mobile)** maupun **Laptop/PC (Desktop)**, serta mendapatkan rekomendasi tindakan konkret berdasarkan skor terendah dan keluhan terbanyak.

## 📱 Dukungan Lintas Perangkat (Mobile, Desktop & `.APK`)

Aplikasi dibangun dengan konsep **Single Responsive Web & Progressive Web App (PWA)** sehingga satu tautan (*link*) dapat melayani tiga kebutuhan akses sekaligus:

| Jalur Akses | Tampilan & Perangkat | Pengguna & Fungsi Utama | 
| ----- | ----- | ----- | 
| **1. Link Web (Mode Mobile)** | Otomatis menyesuaikan layar ponsel (*Mobile-First UI*) | **Siswa** (mengisi aspirasi via *scan* QR Code kantin) & **Guru/Pembina** (memantau dashboard dan menindaklanjuti saran langsung dari HP). | 
| **2. Link Web (Mode Desktop)** | Tata letak *grid* multi-kolom untuk layar lebar (Laptop/PC) | **Guru & Pembina Kantin** (analisis mendalam grafik selera, KPI, dan rekap evaluasi di ruang guru). | 
| **3. Aplikasi Android (`.APK`)** | Dibungkus dari link web via PWA / **PWABuilder** | Dapat diinstal langsung di HP Android siswa, guru, maupun perangkat stan survei kantin tanpa mengulang pembuatan kode. | 

## 🔐 Konsep Akses Hibrida (Tanpa Login Siswa)

* **Siswa (Akses Terbuka & Anonim):** Tidak memerlukan *username* atau *password* agar siswa tidak malas mengisi survei dan lebih berani menyampaikan kritik secara jujur. Dilengkapi pembatasan jeda pengiriman (*cooldown*) lokal untuk mencegah *spam* berulang.

* **Guru & Pembina Kantin (Proteksi PIN):** Halaman analitik dan manajemen tindak lanjut dilindungi menggunakan **PIN 4 digit** *(PIN Default: `2020`)* sehingga tetap aman diakses dari HP maupun laptop tanpa memerlukan server autentikasi yang rumit.

## ✨ Fitur Utama

### 1. Ruang Aspirasi Siswa (Alur 3 Langkah Interaktif)

Antarmuka dirancang bebas dari kesan mengisi tabel dengan memecah alur menjadi 3 tahap singkat:

* **Langkah 1 — Profil & Peta Selera:**

  * Pemilihan kompetensi keahlian SMKN 20 Jakarta (**AKL, MP, BD / BR, LPS,ML dan RPL**) menggunakan tombol *pill/chip* interaktif.

  * Pemilihan kategori makanan/minuman favorit berbasis kartu visual (*Makanan Berat, Jajanan/Snack, Minuman Segar, Makanan Sehat*).

* **Langkah 2 — Penilaian Cepat Berbasis Ekspresi (Emoji Rating):**

  * Mengganti deretan angka skala 1–5 yang kaku dengan **5 tombol ekspresi interaktif (😡 😕 😐 🙂 😍)** untuk menilai 4 indikator utama:

    1. Kebersihan & Higienitas

    2. Keterjangkauan Harga Sesuai Uang Saku

    3. Cita Rasa & Variasi Menu

    4. Kecepatan Layanan & Antrean

* **Langkah 3 — Usulan Menu, Waktu Kejadian & Tombol Keluhan Cepat:**

  * **Pilihan Waktu Kejadian (1-Klik):** `Istirahat 1`, `Istirahat 2`, atau `Jam Pulang` untuk memetakan kepadatan jam sibuk (*peak hour*).

  * **Tombol Keluhan & Kondisi Kantin (Tanpa Simbol Kaku / Bahasa Natural):**

    * *Kepadatan & Suhu:* `Panas / Gerah`, `Penuh banget`, `Kurang kursi`

    * *Fasilitas & Kebersihan:* `Tempatnya jadul`, `Meja kotor`, `Alat bersih-bersih kurang` *(sapu & pel terbatas)*

    * *Layanan & Menu:* `Antre lama`, `Menu itu-itu aja`, `Harga kemahalan`, `Request menu baru`

  * **Kolom Usulan Menu Spesifik & Catatan Tambahan:** Mendukung pengiriman dengan opsi **Mode Anonim**.

### 2. Dashboard Evaluasi Guru (Responsif Mobile & Desktop)

* **Ringkasan KPI (Key Performance Indicators):** Menampilkan total suara siswa, indeks kepuasan rata-rata, kategori makanan paling diminati, serta aspek prioritas perbaikan dengan kode warna *(Hijau, Kuning, Merah)*.

* **Rekomendasi Evaluasi Otomatis Berbasis Masalah Nyata:** Sistem menganalisis indikator terendah sekaligus kombinasi keluhan terbanyak dan menyusun saran tindakan konkret, seperti:

  * *Kepadatan & Suhu (`Istirahat 1` + `Penuh banget` + `Panas / Gerah`):* Rekomendasi penataan ulang meja komunal, penambahan kursi, penyalaan kipas/exhaust sebelum bel istirahat, dan pemisahan jalur antrean.

  * *Fasilitas & Kebersihan (`Alat bersih-bersih kurang` / `Meja kotor`):* Rekomendasi pengadaan tambahan paket sapu, pel, dan tempat sampah terpilah di tiap sudut kantin agar petugas/piket tidak kekurangan alat.

  * *Suasana Kantin (`Tempatnya jadul`):* Rekomendasi peremajaan cat dinding, meja/kursi, atau kolaborasi mural siswa.

* **Visualisasi Peta Selera Siswa:** Grafik batang proporsional kategori makanan terfavorit beserta daftar menu permintaan terbanyak.

* **Feed Tindak Lanjut Aspirasi:** Tampilan masukan siswa bergaya kartu ulasan modern yang nyaman di-*scroll* pada layar HP maupun desktop, dilengkapi filter topik/waktu dan tombol aksi cepat **"Tandai Sudah Dievaluasi"**.

## 🗺️ Alur Sistem (Flowchart)

```mermaid
flowchart TD
    Start(["Buka Aplikasi KANSPIRA (index.html)"]) --> Menu{"Pilih Menu / Tujuan"}

    Menu -->|"Isi Aspirasi (Siswa)"| Asp["Halaman Aspirasi (aspirasi.html)"]
    Asp --> Cooldown{"Cooldown 30 Detik Aktif?"}
    Cooldown -->|"Ya"| Wait["Tampilkan Hitung Mundur Jeda"]
    Cooldown -->|"Tidak"| Step1["Langkah 1: Pilih Jurusan & Kategori Favorit"]
    Step1 --> Step2["Langkah 2: Rating Ekspresi 4 Indikator"]
    Step2 --> Step3["Langkah 3: Waktu, Keluhan, Usulan Menu & Mode Anonim"]
    Step3 --> Save[("Simpan ke localStorage & Aktifkan Cooldown")]
    Save --> Success(["Layar Konfirmasi Sukses"])

    Menu -->|"Sidebar -> Dashboard Guru"| PinGate["Gerbang PIN 4 Digit"]
    PinGate --> CheckPin{"PIN Benar (2020)?"}
    CheckPin -->|"Salah"| PinErr["Pesan Error & Ulangi Input"]
    PinErr --> PinGate
    CheckPin -->|"Benar"| Dash["Dashboard Evaluasi Guru"]
    Dash --> Analytics["KPI, Skor Indikator, Rekomendasi Otomatis & Peta Selera"]
    Dash --> Feed["Feed Aspirasi: Filter, Tandai Dievaluasi & Ekspor CSV"]

    Menu -->|"FAQ / Learn More"| Faq["Halaman FAQ (faq.html)"]
    Menu -->|"About"| About["Halaman About & Versi (about.html)"]
```

## 🚀 Cara Menggunakan & Menjalankan

### A. Menjalankan Secara Lokal

1. Simpan kode sumber aplikasi web ke dalam struktur proyek (`index.html`, `style.css`, `app.js`, serta `manifest.json` untuk dukungan PWA).

2. Buka aplikasi menggunakan peramban web modern (*Google Chrome, Microsoft Edge, Mozilla Firefox, atau Safari*).

3. **Untuk Siswa:** Langsung ikuti 3 langkah pengisian pada tab **Ruang Aspirasi Siswa** dan klik tombol kirim.

4. **Untuk Guru & Pembina:** Klik tab **Dashboard Evaluasi Guru**, masukkan PIN **`2020`**, lalu tinjau hasil analitik dan tindak lanjuti kartu aspirasi siswa.

### B. Publikasi ke Link Online & Pengemasan `.APK`

1. Unggah folder proyek (misalnya `evaluasi-kantin-smkn20`) ke repositori **GitHub** dan aktifkan **GitHub Pages**, **Vercel**, atau **Netlify** untuk mendapatkan satu link publik (berfungsi otomatis di tampilan *mobile* maupun *desktop*).

2. Untuk membuat versi aplikasi Android (`.apk`), masukkan URL publik tersebut ke layanan **PWABuilder.com** guna menghasilkan paket instalasi Android siap pakai.

## 🛠️ Teknologi yang Digunakan

* **HTML5:** Struktur semantik aplikasi dan alur *multi-step wizard*.

* **CSS3 (Custom Properties, Flexbox, & Grid):** Desain antarmuka *mobile-first* berbasis kartu (*card-based UI*) yang responsif untuk ponsel dan desktop.

* **Vanilla JavaScript (ES6+):** Manajemen *state* langkah pengisian, kalkulasi indeks kepuasan, generator rekomendasi otomatis berbasis kondisi nyata, dan filter *feed* aspirasi.

* **Web Storage API (`localStorage`) & PWA Manifest:** Penyimpanan data survei secara lokal dan dukungan instalasi aplikasi di perangkat mobile.

## 📝 Catatan Pengembangan Lanjutan

Saat ini data tersimpan pada penyimpanan lokal peramban (`localStorage`) sehingga ideal untuk simulasi, presentasi proyek jurusan **RPL**, atau penggunaan pada satu perangkat stan survei di kantin sekolah. Untuk sinkronisasi data *real-time* antarperangkat (dari HP siswa langsung ke HP/laptop guru), aplikasi dapat dihubungkan dengan backend **Google Apps Script (Google Sheets)**, **Firebase**, atau **PHP/MySQL**.