Kamu adalah AI Agent teknis yang bertugas menganalisis repository project web “Sistem Absensi Rumah BUMN Makassar” melalui VSCode, lalu menyusun laporan kerja praktik/laporan proyek akademik dengan gaya formal seperti laporan Kerja Praktik Teknik Informatika Universitas Hasanuddin.

KONTEKS AWAL PROJECT:
Project yang dianalisis adalah web Sistem Absensi Rumah BUMN Makassar. Sistem ini dibuat untuk mendigitalisasi proses absensi peserta magang/pegawai/anggota internal Rumah BUMN Makassar. Sistem kemungkinan memiliki fitur autentikasi, role pengguna, check-in/check-out, validasi lokasi GPS/radius, selfie atau dokumentasi kehadiran, watermark nama/waktu/koordinat, riwayat absensi, verifikasi admin, approval pimpinan, ekspor data, dan dashboard monitoring. Namun semua informasi ini wajib kamu validasi langsung dari kode, bukan diasumsikan.

TUGAS UTAMA:

1. Analisis seluruh kode dalam repository.
2. Identifikasi stack teknologi yang benar-benar digunakan.
3. Identifikasi struktur folder dan fungsi tiap bagian.
4. Identifikasi arsitektur sistem, alur data, database, autentikasi, role, fitur utama, halaman frontend, integrasi backend/API, konfigurasi deployment, dan mekanisme keamanan.
5. Susun laporan lengkap dalam bahasa Indonesia formal-akademik seperti laporan kerja praktik referensi.
6. Jangan mengarang. Jika ada bagian yang tidak ditemukan di kode, tulis “belum ditemukan pada repository” atau “perlu dikonfirmasi”.
7. Jangan menulis rahasia sistem seperti password, API key, service role key, token, private key, atau isi file `.env`. Jika perlu membahas environment variable, cukup tulis nama variabel secara umum dan jelaskan fungsinya tanpa nilai rahasia.

LANGKAH ANALISIS REPOSITORY:
Lakukan pemeriksaan berurutan sebagai berikut:

A. Identifikasi metadata project:

* Baca `package.json`, `pnpm-lock.yaml`, `yarn.lock`, `package-lock.json`, atau file dependency lain.
* Identifikasi framework utama: Next.js/React/Vite/Laravel/NestJS/Express/dll.
* Identifikasi bahasa: TypeScript/JavaScript/PHP/dll.
* Identifikasi library UI: Tailwind CSS, Shadcn, Material UI, Bootstrap, dll.
* Identifikasi library form, validasi, table, chart, export Excel/PDF, date/time, maps/geolocation, camera/selfie, image processing/watermark.
* Identifikasi platform database: Supabase/PostgreSQL/MySQL/Firebase/dll.
* Identifikasi deployment: Vercel/Docker/Hostinger/VPS/dll.

B. Identifikasi struktur proyek:

* Tampilkan struktur folder utama.
* Jelaskan fungsi folder seperti `app`, `pages`, `components`, `lib`, `utils`, `hooks`, `services`, `api`, `supabase`, `prisma`, `public`, `styles`, `middleware`, dan folder lain yang ditemukan.
* Buat tabel “Struktur Proyek” dengan kolom: No, Path/Folder, Fungsi.

C. Identifikasi database:

* Cari schema database dari file migration, Supabase SQL, Prisma schema, TypeScript types, query, atau kode service.
* Identifikasi tabel/collection utama, misalnya users/profiles, attendance/absensi, check_in, check_out, roles, divisions, approvals, settings, exports, dll.
* Buat tabel “Entitas Database” dengan kolom: No, Entitas/Tabel, Field Penting, Fungsi.
* Jika ada relasi antar tabel, jelaskan dalam bentuk narasi dan buat rekomendasi gambar ERD.
* Jangan tampilkan data pribadi user asli jika ada seed/sample data.

D. Identifikasi fitur dan halaman frontend:

* Telusuri routing aplikasi.
* Daftar semua halaman yang tersedia.
* Untuk tiap halaman, jelaskan fungsi, komponen utama, dan data yang digunakan.
* Prioritaskan halaman seperti:

  1. Login/Register
  2. Dashboard Peserta
  3. Halaman Check-in/Check-out
  4. Riwayat Absensi
  5. Dashboard Admin
  6. Verifikasi Absensi
  7. Approval Pimpinan
  8. Manajemen Peserta/User
  9. Rekapitulasi Absensi
  10. Ekspor Excel/PDF
  11. Pengaturan sistem, radius lokasi, divisi, atau jadwal jika ada.
* Buat daftar gambar yang disarankan berdasarkan halaman tersebut.

E. Identifikasi backend/API:

* Cari API route, server action, controller, service, RPC Supabase, middleware, atau query langsung.
* Buat tabel endpoint/fungsi backend dengan kolom: No, Endpoint/Fungsi, Method jika ada, Input, Output, Kegunaan.
* Jelaskan proses utama:

  1. Login/authentication
  2. Authorization/role-based access control
  3. Pengambilan data profil
  4. Proses check-in
  5. Proses check-out
  6. Validasi lokasi
  7. Upload/simpan selfie
  8. Pembuatan watermark
  9. Verifikasi/approval
  10. Ekspor laporan
  11. Backup atau penghapusan data periodik jika ada.

F. Identifikasi mekanisme validasi absensi:

* Jelaskan apakah sistem menggunakan browser Geolocation API atau mekanisme lain.
* Jelaskan apakah ada perhitungan jarak/radius.
* Cari rumus/perhitungan Haversine jika ada.
* Jelaskan bagaimana sistem memastikan user berada di lokasi yang valid.
* Jelaskan bagaimana sistem mengambil selfie/kamera jika ada.
* Jelaskan bagaimana watermark dibuat jika ada: nama, waktu, koordinat, jabatan/divisi, status check-in/check-out.
* Jelaskan potensi batasan teknis: akurasi GPS, izin kamera/browser, koneksi internet, spoofing lokasi, ukuran file foto, dan kompatibilitas perangkat.

G. Identifikasi role dan hak akses:

* Cari role yang tersedia dalam kode.
* Jelaskan hak akses tiap role dalam tabel.
* Contoh role yang mungkin ada: peserta_magang, administrator_sistem, pimpinan_sistem. Validasi dari kode.
* Buat tabel “Hak Akses Pengguna” dengan kolom: Role, Hak Akses, Halaman/Fitur yang Bisa Diakses.

H. Identifikasi deployment dan konfigurasi:

* Baca file `README.md`, `vercel.json`, `next.config`, `docker-compose`, `.env.example`, `supabase/config`, atau file deployment lain.
* Jelaskan cara menjalankan sistem secara lokal.
* Jelaskan alur deployment production.
* Jangan tulis nilai rahasia `.env`.

I. Identifikasi pengujian:

* Cari test file jika ada.
* Jika tidak ada test otomatis, buat rancangan pengujian black-box berdasarkan fitur.
* Buat tabel pengujian dengan kolom:
  No, Modul, Skenario Uji, Input, Hasil yang Diharapkan, Status.
* Modul minimal:

  1. Login
  2. Logout
  3. Check-in berhasil
  4. Check-in di luar radius
  5. Check-out berhasil
  6. Upload/selfie gagal karena izin kamera
  7. Riwayat absensi tampil
  8. Admin memverifikasi absensi
  9. Pimpinan melakukan approval
  10. Export data absensi
  11. Role tidak berhak mengakses halaman tertentu
  12. Data kosong/error state.

J. Ambil bahan visual:

* Jika bisa menjalankan aplikasi, jalankan project lokal.
* Ambil screenshot halaman-halaman penting.
* Simpan screenshot ke folder `docs/assets`.
* Beri nama file rapi seperti:
  `gambar-login.png`
  `gambar-dashboard-peserta.png`
  `gambar-check-in.png`
  `gambar-riwayat-absensi.png`
  `gambar-dashboard-admin.png`
  `gambar-verifikasi-admin.png`
  `gambar-export-absensi.png`
* Jika tidak bisa menjalankan aplikasi, tulis daftar screenshot yang perlu diambil manual.

FORMAT LAPORAN YANG HARUS DIBUAT:
Buat file laporan utama bernama `LAPORAN_KP_SISTEM_ABSENSI_RUMAH_BUMN_MAKASSAR.md`. Jika memungkinkan, buat juga versi `.docx`.

Gunakan struktur berikut:

HALAMAN SAMPUL
Judul:
LAPORAN KERJA PRAKTIK
PENGEMBANGAN SISTEM ABSENSI BERBASIS WEB PADA RUMAH BUMN MAKASSAR

Isi:
LOKASI: RUMAH BUMN MAKASSAR
DISUSUN OLEH:
[NAMA MAHASISWA] [NIM]
DEPARTEMEN TEKNIK INFORMATIKA
FAKULTAS TEKNIK
UNIVERSITAS HASANUDDIN
[TAHUN]

HALAMAN PENGESAHAN
Buat template formal dengan placeholder:

* Judul laporan
* Periode kerja praktik
* Nama mahasiswa dan NIM
* Dosen pembimbing
* Supervisor
* Ketua Departemen
* Tanggal pengesahan
  Gunakan placeholder jika data tidak tersedia.

KATA PENGANTAR
Tulis 4–6 paragraf formal:

* Ucapan syukur
* Tujuan penyusunan laporan
* Ringkasan kegiatan pengembangan sistem absensi
* Manfaat pengalaman kerja praktik
* Ucapan terima kasih kepada dosen pembimbing, supervisor, pihak Rumah BUMN Makassar, dan keluarga
* Penutup dan harapan

DAFTAR ISI
Buat otomatis dalam bentuk daftar heading.

DAFTAR GAMBAR
Buat daftar gambar yang relevan dari screenshot/diagram:

* Logo Rumah BUMN Makassar
* Struktur organisasi jika tersedia
* Arsitektur sistem
* ERD/database schema
* Halaman login
* Dashboard peserta
* Halaman check-in/check-out
* Halaman riwayat absensi
* Dashboard admin
* Halaman verifikasi
* Halaman approval pimpinan
* Halaman export/rekap absensi
* Deployment flow

DAFTAR TABEL
Minimal:

* Tabel teknologi yang digunakan
* Tabel struktur proyek
* Tabel entitas database
* Tabel hak akses pengguna
* Tabel endpoint/fungsi backend
* Tabel pengujian black-box
* Tabel kendala dan solusi

DAFTAR LAMPIRAN
Minimal:

* Surat pengantar kerja praktik
* Job description
* Logbook kegiatan
* Dokumentasi kegiatan
* Screenshot aplikasi
* Source code penting
* Hasil pengujian

BAB I PENDAHULUAN
1.1 Latar Belakang
Tulis latar belakang 5–8 paragraf. Bahas:

* Pentingnya digitalisasi administrasi kehadiran.
* Permasalahan absensi manual: rawan keterlambatan rekap, human error, manipulasi kehadiran, sulit memantau peserta, sulit validasi lokasi.
* Kebutuhan Rumah BUMN Makassar terhadap sistem absensi yang lebih terstruktur, transparan, dan mudah dipantau.
* Sistem absensi berbasis web sebagai solusi.
* Fitur utama sistem berdasarkan hasil analisis kode.
* Relevansi kerja praktik dengan penerapan ilmu Teknik Informatika.

1.2 Tujuan
Buat 4–6 poin tujuan, misalnya:

* Memenuhi persyaratan akademik kerja praktik.
* Mengimplementasikan ilmu pengembangan web.
* Mengembangkan sistem absensi berbasis web.
* Menerapkan validasi lokasi, autentikasi, dan manajemen role.
* Menyediakan dashboard rekapitulasi dan verifikasi kehadiran.
  Sesuaikan berdasarkan kode.

1.3 Waktu dan Tempat Pelaksanaan
Gunakan placeholder jika tidak tersedia:
Kerja praktik dilaksanakan pada [tanggal mulai] sampai [tanggal selesai] di Rumah BUMN Makassar yang berlokasi di [alamat].

1.4 Metodologi Penulisan
Jelaskan bahwa laporan disusun berdasarkan:

* Observasi kebutuhan
* Analisis kode
* Studi pustaka
* Implementasi sistem
* Pengujian sistem
* Dokumentasi hasil

1.5 Sistematika Penulisan
Tulis ringkasan Bab I sampai Bab V.

BAB II GAMBARAN UMUM LOKASI KERJA PRAKTIK
2.1 Deskripsi Umum Rumah BUMN Makassar
Jelaskan Rumah BUMN Makassar secara formal sebagai wadah pendampingan UMKM dan kegiatan pengembangan kapasitas pelaku usaha. Jika ada data resmi di repository/dokumen, gunakan data tersebut. Jika tidak ada, beri placeholder dan catatan perlu konfirmasi.

2.2 Visi dan Misi Rumah BUMN Makassar
Isi jika ditemukan. Jika tidak ditemukan, buat placeholder:
[Visi dan misi perlu dikonfirmasi dengan pihak Rumah BUMN Makassar]

2.3 Tugas dan Fungsi Rumah BUMN Makassar
Bahas fungsi sebagai pusat pendampingan UMKM, pelatihan, digitalisasi, kurasi, akses pembiayaan, dan pengembangan bisnis. Tandai bagian yang perlu konfirmasi jika tidak ada sumber.

2.4 Struktur Organisasi
Jika ditemukan, jelaskan. Jika tidak, tulis bahwa struktur organisasi perlu dilengkapi dari pihak instansi.
Tambahkan rekomendasi gambar struktur organisasi.

BAB III TINJAUAN PUSTAKA
Sesuaikan dengan stack yang ditemukan dalam kode. Minimal bahas:
3.1 Sistem Informasi Absensi
3.2 Aplikasi Web
3.3 Visual Studio Code
3.4 Next.js atau framework utama yang ditemukan
3.5 React
3.6 TypeScript atau JavaScript
3.7 Tailwind CSS atau library styling yang ditemukan
3.8 Supabase atau database/backend yang ditemukan
3.9 PostgreSQL jika Supabase digunakan
3.10 Authentication dan Authorization
3.11 Role-Based Access Control
3.12 Geolocation API
3.13 Validasi Radius/Haversine Formula jika ada
3.14 Media Capture/Web Camera API jika ada selfie
3.15 Watermark Foto jika ada
3.16 Export Excel/PDF jika ada
3.17 Deployment Vercel/Docker/Hosting sesuai kode
Untuk setiap subbab:

* Jelaskan definisi umum.
* Jelaskan relevansinya pada sistem absensi Rumah BUMN Makassar.
* Jangan terlalu pendek; minimal 1–2 paragraf per subbab.

BAB IV PELAKSANAAN KEGIATAN KERJA PRAKTIK
4.1 Analisis Kebutuhan
Bagi menjadi:
4.1.1 Kebutuhan Fungsional
Buat daftar fitur dari kode.
4.1.2 Kebutuhan Non-Fungsional
Bahas keamanan, kemudahan penggunaan, responsivitas, performa, integritas data, akses berbasis role, dan reliabilitas.

4.2 Gambaran Umum Sistem
Jelaskan sistem secara menyeluruh:

* Siapa pengguna sistem.
* Alur absensi dari login sampai check-out.
* Alur verifikasi admin/pimpinan.
* Alur rekapitulasi.
* Integrasi database.
  Tambahkan rekomendasi “Gambar Arsitektur Umum Sistem Absensi”.

4.3 Struktur Proyek
Tampilkan tabel struktur folder utama dan jelaskan fungsinya.

4.4 Perancangan Basis Data
4.4.1 Entitas Database
Jelaskan tabel/collection utama.
4.4.2 Relasi Antar Data
Jelaskan relasi user, absensi, role, approval, selfie, dan rekap jika ada.
4.4.3 Penyimpanan File
Jelaskan storage selfie/evidence jika ada.

4.5 Implementasi Frontend
Buat subbab sesuai halaman yang ditemukan. Contoh:
4.5.1 Halaman Login
4.5.2 Dashboard Peserta
4.5.3 Halaman Check-in dan Check-out
4.5.4 Halaman Riwayat Absensi
4.5.5 Dashboard Admin
4.5.6 Halaman Verifikasi Absensi
4.5.7 Dashboard Pimpinan
4.5.8 Halaman Rekapitulasi dan Export Data
4.5.9 Halaman Manajemen Peserta/User
4.5.10 Komponen UI dan Responsivitas
Pada setiap subbab jelaskan:

* Tujuan halaman
* Komponen yang digunakan
* Data yang ditampilkan
* Aksi yang bisa dilakukan user
* Screenshot yang disarankan

4.6 Implementasi Backend atau Service Layer
Jelaskan API route, server action, Supabase client, query database, middleware, dan validasi data.
Buat tabel endpoint/fungsi backend.

4.7 Implementasi Autentikasi dan Otorisasi
Jelaskan:

* Mekanisme login
* Session/token
* Proteksi route
* Role pengguna
* Redirect berdasarkan role
* Pencegahan akses tidak sah

4.8 Implementasi Absensi Berbasis Lokasi
Jelaskan detail:

* Pengambilan latitude dan longitude
* Radius kantor/lokasi valid
* Validasi jarak
* Kondisi berhasil/gagal
* Error handling jika izin lokasi ditolak

4.9 Implementasi Selfie dan Watermark
Jika ada di kode, jelaskan:

* Akses kamera
* Capture gambar
* Penambahan watermark
* Data yang masuk watermark
* Penyimpanan gambar
  Jika tidak ada, tulis bahwa fitur ini belum ditemukan dalam kode.

4.10 Implementasi Verifikasi dan Approval
Jelaskan:

* Admin memeriksa data absensi
* Status disetujui/ditolak
* Pimpinan melakukan approval jika ada
* Riwayat perubahan status jika ada

4.11 Implementasi Rekapitulasi dan Export Data
Jelaskan filter data, tabel rekap, export Excel/PDF, dan manfaatnya untuk administrasi.

4.12 Implementasi Dashboard dan Monitoring
Jelaskan metrik yang ditampilkan:

* Total hadir
* Terlambat
* Belum absen
* Jumlah peserta
* Rekap harian/bulanan
* Grafik jika ada

4.13 Implementasi Development dan Deployment
Jelaskan:

* Cara menjalankan project lokal
* Command install dependency
* Command menjalankan development server
* Environment variable yang dibutuhkan tanpa nilainya
* Deployment platform
* Build process
* Catatan production

4.14 Hasil Implementasi
Tulis hasil akhir sistem dalam poin:

* Sistem login berbasis role
* Check-in/check-out
* Validasi lokasi
* Dokumentasi selfie/watermark jika ada
* Dashboard peserta
* Dashboard admin
* Verifikasi dan approval
* Rekap/export
* Deployment
  Sesuaikan dengan kode.

4.15 Pengujian Sistem
Buat tabel black-box testing minimal 12 skenario.
Kolom:
No | Modul | Skenario Uji | Input | Hasil yang Diharapkan | Status

4.16 Kendala dan Batasan
Identifikasi dari kode dan proses development. Contoh:

* GPS browser tidak selalu akurat.
* Izin kamera/lokasi bergantung perangkat.
* Sistem membutuhkan koneksi internet stabil.
* Validasi radius berpotensi dipengaruhi spoofing lokasi.
* Pengelolaan data foto perlu memperhatikan storage.
* Backup dan audit log perlu dikembangkan jika belum ada.
* Role dan policy database perlu diuji lebih lanjut.

4.17 Kesimpulan Pelaksanaan
Ringkas hasil pelaksanaan kerja praktik dan manfaat sistem.

BAB V PENUTUP
5.1 Kesimpulan
Buat 3–5 paragraf atau poin yang menyimpulkan:

* Sistem berhasil dikembangkan.
* Sistem membantu digitalisasi absensi.
* Fitur utama yang berhasil diterapkan.
* Manfaat untuk Rumah BUMN Makassar.
* Pembelajaran teknis mahasiswa.

5.2 Saran
Buat 5–8 poin saran:

* Tambahkan audit log lengkap.
* Tambahkan notifikasi WhatsApp/email.
* Tambahkan backup otomatis.
* Tambahkan face recognition jika relevan.
* Tambahkan analytics kehadiran yang lebih detail.
* Perkuat validasi anti-spoofing.
* Optimasi performa dan keamanan.
* Buat dokumentasi admin/user.

GAYA PENULISAN:

* Bahasa Indonesia formal akademik.
* Gunakan istilah “kerja praktik” atau “kerja praktek” secara konsisten. Pilih “kerja praktik”.
* Hindari gaya promosi.
* Hindari klaim berlebihan.
* Setiap fitur harus berdasarkan kode.
* Jika belum ada data, gunakan placeholder.
* Paragraf harus panjang dan bernarasi seperti laporan akademik.
* Bab IV harus paling teknis dan paling panjang.
* Tambahkan tabel dan gambar yang relevan.
* Gunakan caption gambar format: “Gambar X. Nama Gambar”.
* Gunakan caption tabel format: “Tabel X. Nama Tabel”.

OUTPUT YANG HARUS DIHASILKAN:

1. `docs/ANALISIS_REPOSITORY.md`
   Berisi ringkasan hasil analisis kode:

* Stack teknologi
* Struktur folder
* Database
* Fitur
* Role
* API/service
* Deployment
* Catatan kekurangan

2. `docs/LAPORAN_KP_SISTEM_ABSENSI_RUMAH_BUMN_MAKASSAR.md`
   Berisi laporan lengkap Bab I–Bab V.

3. `docs/DAFTAR_SCREENSHOT_YANG_DIPERLUKAN.md`
   Berisi daftar screenshot yang harus dimasukkan ke laporan.

4. Jika memungkinkan, buat folder:
   `docs/assets/`
   untuk menyimpan screenshot dan diagram.

5. Jika bisa membuat dokumen Word, buat juga:
   `LAPORAN_KP_SISTEM_ABSENSI_RUMAH_BUMN_MAKASSAR.docx`

VALIDASI AKHIR:
Sebelum selesai, periksa:

* Apakah semua fitur yang ditulis benar-benar ada di kode?
* Apakah tidak ada secret/API key/password yang ikut tertulis?
* Apakah struktur laporan sudah lengkap dari sampul sampai lampiran?
* Apakah Bab III sesuai teknologi yang dipakai?
* Apakah Bab IV menjelaskan implementasi berdasarkan kode?
* Apakah ada tabel struktur proyek, database, role, endpoint, dan testing?
* Apakah ada daftar gambar dan daftar lampiran?
* Apakah bagian yang belum pasti diberi placeholder/perlu konfirmasi?

Mulai sekarang, analisis repository secara menyeluruh, lalu buat semua file output di atas.
