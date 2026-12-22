# PRD Ringkas — KANSPIRA (Kantin Aspirasi Sekolah)

## 1. Ringkasan Produk
Aplikasi web & PWA/APK ringan untuk menampung aspirasi, saran, dan laporan terkait kantin sekolah secara tertib, terukur, dan bisa diakses tanpa perlu instalasi dari Google Play Store. Dirancang dengan arsitektur white-label (Google Apps Script + Google Sheets) agar mudah diduplikasi ke sekolah lain.

---

## 2. Peran & Struktur Halaman

| Halaman | Pengguna | Fungsi Utama |
| :--- | :--- | :--- |
| `index.html` | Publik / Siswa / Guru | Pintu masuk utama, status layanan (buka/tutup), pengumuman real-time, dan modal instalasi PWA (Pasang KANSPIRA). |
| `pages/aspirasi.html` | Siswa / Guru | Formulir pengiriman aspirasi (mendukung mode anonim) dengan validasi input, batas kuota mingguan, dan filter kata kasar. |
| `pages/layanan-tutup.html` | Semua Pengguna | Halaman fallback saat layanan di luar jam operasional atau ditutup manual oleh admin, dilengkapi tombol tutup aplikasi. |
| `guru.html` | Guru / Pembina Kantin | Dashboard evaluasi berbasis PIN server-side untuk melihat analitik, memverifikasi, dan menindaklanjuti aspirasi siswa. |
| `admin.html` | Admin / Pengawas | Control panel berbasis PIN (mendukung baris angka atas & Numpad), toggle jadwal otomatis, pengumuman real-time, dan moderasi data. |

---

## 3. Aturan Operasional & Data (`google-apps-script.gs` / `Code.gs` + Google Sheets)

- **Jadwal Operasional Otomatis (WIB):**
  - Menggunakan 4 kunci konfigurasi di Google Sheets: `schedule_enabled`, `open_days`, `open_time`, dan `close_time`.
  - Wajib disimpan sebagai teks polos (*plain text* / format `@`) untuk mencegah bug konversi objek `Date` (seperti tahun `1899`).
  - Sanitasi waktu di frontend dan backend menggunakan `normalizeTimeHHmm` dan `formatTimeClean`.
- **Filter Kata Kasar & Moderasi:**
  - Normalisasi teks sebelum pencocokan (hapus tanda baca/spasi sisipan dan *collapse* huruf berulang).
  - Pisahkan antara daftar blokir keras (umpatan/organ tubuh/seksual) dan kata pantauan (seperti `sampah`, `ampas`, `bau`) yang tetap boleh masuk karena relevan dengan keluhan kantin.
- **Kontrol Pengumuman:**
  - Teks pengumuman real-time dapat diaktifkan/dinonaktifkan langsung dari `admin.html`.

---

## 4. Kebutuhan PWA, UI & Aksesibilitas

- **Instalasi PWA Lintas Platform:**
  - Dialog instalasi otomatis untuk browser berbasis Chromium/Android, serta panduan manual (*Bagikan → Tambahkan ke Layar Utama*) untuk Safari (iOS/iPadOS).
- **Aksesibilitas Input:**
  - Input PIN di `admin.html` wajib menerima `event.key` (`/^[0-9]$/`) agar tombol angka Numpad (saat Num Lock aktif) berfungsi sama baiknya dengan baris angka atas.
- **Pembaruan Terkontrol:**
  - Manajemen versi cache ditangani lewat Service Worker (`sw.js`). Wajib naikkan versi cache setiap kali ada perubahan aset frontend.
- **Gaya Visual:**
  - Desain ringkas, bersih, tanpa estetika generik; ikon SVG garis tegas (`stroke="#111"`, `stroke-width="2.2"`) dan bahasa sehari-hari yang mudah dipahami semua usia di lingkungan sekolah.

---

## 5. Batasan Teknis & Aturan AI

- **Nol Proses Background:** Pengembangan dan pengujian dijalankan manual oleh developer (tanpa server otomatis seperti `npm run dev` atau `php artisan serve` dari agen AI) untuk menjaga umur SSD dan kontrol resource.
- **Edit Minimal & Anti-Duplikasi:** Setiap perubahan hanya menyentuh blok yang relevan—jangan menulis ulang satu file penuh dan pastikan tidak ada fungsi, CSS, atau elemen modal yang ganda.
- **Jangan Ubah Kunci Backend:** Nama kunci konfigurasi di Google Sheets tidak boleh diubah sepihak.

---

## 6. Checklist White-Label (Duplikasi ke Sekolah Baru)

- [ ] Salin Google Sheets & deploy ulang `Code.gs` / `google-apps-script.gs` baru (agar data, PIN, dan jadwal antar sekolah terpisah).
- [ ] Ganti nama aplikasi, nama sekolah (jika perlu), dan ikon (`./icons/icon.svg`).
- [ ] Perbarui URL endpoint API Apps Script di frontend (`GAS_WEB_APP_URL` di `app.js`).
- [ ] Sesuaikan `name`, `short_name`, dan ikon di `manifest.json`, `manifest-guru.json`, dan `manifest-admin.json`.
- [ ] Ubah nama cache di `sw.js` agar tidak bentrok dengan instansi sekolah lain.
- [ ] Uji alur: status buka/tutup WIB, input PIN via Numpad, pengiriman aspirasi, dan pop-up instalasi PWA (Android & Safari).
