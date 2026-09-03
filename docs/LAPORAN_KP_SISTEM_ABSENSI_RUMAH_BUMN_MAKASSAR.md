# HALAMAN SAMPUL

**LAPORAN KERJA PRAKTIK**

**PENGEMBANGAN SISTEM ABSENSI BERBASIS WEB PADA RUMAH BUMN MAKASSAR**

**LOKASI: RUMAH BUMN MAKASSAR**

**DISUSUN OLEH:**

**[NAMA MAHASISWA] [NIM]**

**DEPARTEMEN TEKNIK INFORMATIKA**  
**FAKULTAS TEKNIK**  
**UNIVERSITAS HASANUDDIN**  
**[TAHUN]**

---

# HALAMAN PENGESAHAN

Laporan Kerja Praktik dengan judul **"Pengembangan Sistem Absensi Berbasis Web pada Rumah BUMN Makassar"** disusun sebagai salah satu bentuk pertanggungjawaban akademik atas pelaksanaan kerja praktik pada Rumah BUMN Makassar.

| Keterangan | Isi |
|---|---|
| Judul Laporan | Pengembangan Sistem Absensi Berbasis Web pada Rumah BUMN Makassar |
| Periode Kerja Praktik | [Tanggal mulai] sampai [tanggal selesai] |
| Nama Mahasiswa | [Nama mahasiswa] |
| NIM | [NIM] |
| Departemen | Teknik Informatika |
| Fakultas | Fakultas Teknik |
| Universitas | Universitas Hasanuddin |
| Lokasi Kerja Praktik | Rumah BUMN Makassar |
| Dosen Pembimbing | [Nama dosen pembimbing] |
| Supervisor/Pembimbing Lapangan | [Nama supervisor] |
| Ketua Departemen | [Nama Ketua Departemen] |
| Tanggal Pengesahan | [Tanggal pengesahan] |

Makassar, [tanggal pengesahan]

| Menyetujui | Mengetahui |
|---|---|
| Dosen Pembimbing | Supervisor/Pembimbing Lapangan |
| [Nama dan tanda tangan] | [Nama dan tanda tangan] |

Ketua Departemen Teknik Informatika  
[Nama dan tanda tangan]

---

# KATA PENGANTAR

Puji syukur penulis panjatkan ke hadirat Tuhan Yang Maha Esa karena atas rahmat dan karunia-Nya laporan kerja praktik ini dapat disusun dengan baik. Laporan ini dibuat sebagai bentuk pertanggungjawaban akademik atas kegiatan kerja praktik yang dilaksanakan pada Rumah BUMN Makassar, khususnya pada kegiatan analisis dan pengembangan sistem absensi berbasis web.

Penyusunan laporan ini bertujuan untuk mendokumentasikan proses pengembangan perangkat lunak, mulai dari identifikasi kebutuhan, analisis repository, perancangan fitur, implementasi halaman dan service layer, sampai rancangan pengujian sistem. Sistem yang dianalisis merupakan aplikasi absensi digital yang digunakan untuk mendukung pencatatan kehadiran, pengajuan izin atau sakit, validasi lokasi, dokumentasi foto, rekapitulasi, dan pemantauan oleh pihak yang berwenang.

Kegiatan kerja praktik memberikan pengalaman langsung dalam menerapkan ilmu Teknik Informatika pada kebutuhan operasional nyata. Melalui sistem ini, proses absensi yang sebelumnya berpotensi dilakukan secara manual dapat diarahkan menjadi lebih terstruktur, terdokumentasi, dan dapat dipantau melalui dashboard berbasis role. Pengalaman ini juga memperkuat pemahaman penulis mengenai pengembangan aplikasi web modern, autentikasi, otorisasi, basis data, integrasi storage, dan validasi berbasis lokasi.

Penulis menyampaikan terima kasih kepada dosen pembimbing, supervisor atau pembimbing lapangan, pihak Rumah BUMN Makassar, keluarga, serta seluruh pihak yang telah memberikan dukungan selama pelaksanaan kerja praktik dan penyusunan laporan ini. Dukungan tersebut menjadi bagian penting dalam penyelesaian kegiatan dan dokumentasi hasil kerja praktik.

Penulis menyadari bahwa laporan ini masih dapat disempurnakan, terutama pada bagian data administratif instansi, struktur organisasi, periode kegiatan, dan hasil pengujian aktual yang perlu dikonfirmasi dengan pihak terkait. Oleh karena itu, kritik dan saran yang membangun sangat diharapkan agar laporan ini dapat menjadi dokumen akademik yang lebih lengkap dan bermanfaat.

---

# DAFTAR ISI

- HALAMAN SAMPUL
- HALAMAN PENGESAHAN
- KATA PENGANTAR
- DAFTAR ISI
- DAFTAR GAMBAR
- DAFTAR TABEL
- DAFTAR LAMPIRAN
- BAB I PENDAHULUAN
  - 1.1 Latar Belakang
  - 1.2 Tujuan
  - 1.3 Waktu dan Tempat Pelaksanaan
  - 1.4 Metodologi Penulisan
  - 1.5 Sistematika Penulisan
- BAB II GAMBARAN UMUM LOKASI KERJA PRAKTIK
  - 2.1 Deskripsi Umum Rumah BUMN Makassar
  - 2.2 Visi dan Misi Rumah BUMN Makassar
  - 2.3 Tugas dan Fungsi Rumah BUMN Makassar
  - 2.4 Struktur Organisasi
- BAB III TINJAUAN PUSTAKA
- BAB IV PELAKSANAAN KEGIATAN KERJA PRAKTIK
- BAB V PENUTUP
- DAFTAR PUSTAKA
- LAMPIRAN

---

# DAFTAR GAMBAR

| No | Gambar | Keterangan |
|---:|---|---|
| 1 | Gambar 1. Logo Rumah BUMN Makassar | Perlu dilengkapi dari asset resmi atau screenshot. |
| 2 | Gambar 2. Struktur Organisasi Rumah BUMN Makassar | Perlu dikonfirmasi dengan instansi. |
| 3 | Gambar 3. Arsitektur Sistem Absensi | Dapat dibuat dari `docs/assets/diagram-arsitektur-sistem.mmd`. |
| 4 | Gambar 4. ERD Database Sistem Absensi | Dapat dibuat dari `docs/assets/diagram-erd.mmd`. |
| 5 | Gambar 5. Halaman Login | Perlu screenshot manual. |
| 6 | Gambar 6. Halaman Register | Perlu screenshot manual. |
| 7 | Gambar 7. Dashboard Peserta | Perlu screenshot manual. |
| 8 | Gambar 8. Dashboard Pimpinan | Perlu screenshot manual. |
| 9 | Gambar 9. Halaman Check-in dan Check-out | Perlu screenshot manual. |
| 10 | Gambar 10. Kamera dan Watermark Foto | Perlu screenshot manual. |
| 11 | Gambar 11. Riwayat Absensi | Perlu screenshot manual. |
| 12 | Gambar 12. Pengajuan Izin atau Sakit | Perlu screenshot manual. |
| 13 | Gambar 13. Verifikasi Absensi Admin | Perlu screenshot manual. |
| 14 | Gambar 14. Approval Izin Pimpinan | Perlu screenshot manual. |
| 15 | Gambar 15. Rekap dan Export Absensi | Perlu screenshot manual. |
| 16 | Gambar 16. Analytics Kehadiran | Perlu screenshot manual. |
| 17 | Gambar 17. Deployment Flow | Perlu dibuat sebagai diagram tambahan. |

---

# DAFTAR TABEL

| No | Tabel | Keterangan |
|---:|---|---|
| 1 | Tabel 1. Teknologi yang Digunakan | Stack teknologi repository. |
| 2 | Tabel 2. Struktur Proyek | Struktur folder dan fungsi. |
| 3 | Tabel 3. Entitas Database | Tabel/entitas dan field penting. |
| 4 | Tabel 4. Hak Akses Pengguna | Role dan akses fitur. |
| 5 | Tabel 5. Halaman Frontend | Daftar route aplikasi. |
| 6 | Tabel 6. Endpoint/Fungsi Backend | Route handler dan service layer. |
| 7 | Tabel 7. Pengujian Black-box | Rancangan skenario pengujian. |
| 8 | Tabel 8. Kendala dan Solusi | Catatan teknis dan rekomendasi. |

---

# DAFTAR LAMPIRAN

| No | Lampiran | Keterangan |
|---:|---|---|
| 1 | Surat pengantar kerja praktik | Perlu dilengkapi. |
| 2 | Job description | Perlu dilengkapi berdasarkan penugasan resmi. |
| 3 | Logbook kegiatan | Perlu dilengkapi berdasarkan kegiatan aktual. |
| 4 | Dokumentasi kegiatan | Perlu dilengkapi foto kegiatan yang disetujui. |
| 5 | Screenshot aplikasi | Mengacu pada `docs/DAFTAR_SCREENSHOT_YANG_DIPERLUKAN.md`. |
| 6 | Source code penting | Cuplikan route handler, schema, dan komponen inti. |
| 7 | Hasil pengujian | Perlu dilengkapi setelah UAT. |

---

# BAB I PENDAHULUAN

## 1.1 Latar Belakang

Digitalisasi administrasi kehadiran menjadi kebutuhan penting dalam pengelolaan kegiatan organisasi, termasuk pada lingkungan kerja praktik, magang, dan kegiatan internal instansi. Pencatatan kehadiran yang dilakukan secara manual dapat menimbulkan beberapa kendala, seperti keterlambatan rekapitulasi, potensi kesalahan pencatatan, kesulitan memverifikasi lokasi kehadiran, serta terbatasnya kemampuan pengelola dalam memantau status peserta secara real-time.

Rumah BUMN Makassar sebagai lokasi kerja praktik memiliki kebutuhan terhadap sistem yang mampu mendukung pencatatan kehadiran secara lebih terstruktur dan terdokumentasi. Berdasarkan analisis repository, sistem yang dikembangkan diarahkan sebagai aplikasi absensi digital berbasis web untuk peserta magang, administrator sistem, dan pimpinan sistem. Sistem ini tidak hanya mencatat jam masuk dan jam keluar, tetapi juga mengintegrasikan validasi lokasi, foto selfie, watermark, riwayat, rekapitulasi, pengajuan izin atau sakit, dan dashboard monitoring.

Permasalahan utama yang ingin diselesaikan oleh sistem ini adalah bagaimana memastikan bahwa proses absensi dapat dilakukan secara mandiri oleh pengguna, tetapi tetap memiliki bukti pendukung yang dapat diperiksa oleh pengelola. Oleh karena itu, sistem menggunakan Browser Geolocation API untuk mengambil koordinat, rumus Haversine untuk menghitung jarak terhadap lokasi kantor, serta kamera perangkat untuk menghasilkan foto bukti absensi. Foto tersebut diberi watermark yang memuat informasi waktu, lokasi, identitas pengguna, dan konteks absensi.

Selain absensi harian, sistem juga mengakomodasi kondisi pengguna yang tidak dapat hadir melalui modul pengajuan izin dan sakit. Berdasarkan kode yang ditemukan, pengajuan izin memiliki alur bertingkat: peserta mengajukan, administrator melakukan verifikasi atau hold, dan pimpinan melakukan approval atau reject final. Jika pengajuan disetujui dan memengaruhi status kehadiran, sistem membuat atau memperbarui data attendance menjadi izin atau sakit.

Sistem juga menyediakan dashboard dan rekapitulasi bagi administrator serta pimpinan. Halaman rekap mendukung filter tanggal, filter divisi, pencarian, preview foto, export CSV, dan export Excel dengan foto. Halaman analytics menggunakan visualisasi grafik untuk memperlihatkan tren kehadiran, distribusi status, statistik divisi, dan top performer. Fitur ini membantu proses monitoring dan evaluasi kehadiran secara lebih mudah.

Dari sisi akademik, pengembangan sistem ini relevan dengan penerapan ilmu Teknik Informatika, khususnya pada bidang rekayasa perangkat lunak, pengembangan aplikasi web, basis data, autentikasi, otorisasi, integrasi API, pengolahan media, dan pengujian perangkat lunak. Repository menunjukkan penggunaan Next.js, React, TypeScript, Supabase, PostgreSQL, Supabase Storage, Tailwind CSS, dan berbagai library pendukung yang umum digunakan pada pengembangan web modern.

Laporan ini disusun berdasarkan analisis kode pada repository, bukan berdasarkan asumsi fitur. Bagian yang tidak ditemukan atau belum memiliki data resmi ditandai sebagai "belum ditemukan pada repository" atau "perlu dikonfirmasi" agar laporan tetap akurat dan dapat dilengkapi pada tahap finalisasi.

## 1.2 Tujuan

Tujuan penyusunan laporan kerja praktik ini adalah sebagai berikut:

1. Memenuhi salah satu persyaratan akademik pelaksanaan kerja praktik pada Departemen Teknik Informatika Fakultas Teknik Universitas Hasanuddin.
2. Mendokumentasikan proses analisis dan pengembangan sistem absensi berbasis web pada Rumah BUMN Makassar.
3. Mengidentifikasi stack teknologi, struktur proyek, database, fitur, role, halaman frontend, API, dan konfigurasi deployment yang digunakan pada repository.
4. Menjelaskan implementasi autentikasi, otorisasi, absensi berbasis lokasi, kamera, watermark, izin/sakit, rekapitulasi, dan dashboard monitoring berdasarkan kode.
5. Menyusun rancangan pengujian black-box untuk memastikan fitur utama dapat divalidasi melalui UAT.
6. Memberikan catatan kendala, batasan, dan rekomendasi pengembangan lanjutan.

## 1.3 Waktu dan Tempat Pelaksanaan

Kerja praktik dilaksanakan pada [tanggal mulai] sampai [tanggal selesai] di Rumah BUMN Makassar yang berlokasi di [alamat lengkap]. Informasi tanggal dan alamat lengkap belum ditemukan pada repository sehingga perlu dikonfirmasi dengan pihak instansi atau dokumen administrasi kerja praktik.

## 1.4 Metodologi Penulisan

Metodologi penulisan laporan dilakukan melalui observasi kebutuhan sistem berdasarkan fitur yang terdapat pada repository, analisis kode sumber, pemeriksaan schema dan migration database, pemeriksaan route handler API, identifikasi halaman frontend, serta penyusunan rancangan pengujian. Selain itu, dokumen UAT yang tersedia pada repository digunakan sebagai bahan pendukung untuk menyusun skenario pengujian black-box.

Analisis dilakukan dengan prinsip tidak mengarang fitur. Apabila suatu fitur, data instansi, atau dokumen pendukung tidak ditemukan pada repository, laporan mencantumkan catatan "belum ditemukan pada repository" atau "perlu dikonfirmasi". Nilai rahasia sistem seperti API key, service role key, token, password, private key, dan isi file environment tidak dicantumkan.

## 1.5 Sistematika Penulisan

BAB I berisi pendahuluan, latar belakang, tujuan, waktu dan tempat pelaksanaan, metodologi penulisan, serta sistematika laporan. BAB II berisi gambaran umum Rumah BUMN Makassar sebagai lokasi kerja praktik, termasuk deskripsi umum, visi misi, tugas fungsi, dan struktur organisasi yang perlu dilengkapi dari sumber resmi. BAB III berisi tinjauan pustaka mengenai konsep dan teknologi yang digunakan dalam sistem. BAB IV berisi pelaksanaan kegiatan kerja praktik, analisis kebutuhan, struktur proyek, database, implementasi frontend/backend, autentikasi, absensi lokasi, izin, rekapitulasi, deployment, pengujian, kendala, dan hasil implementasi. BAB V berisi kesimpulan dan saran pengembangan lanjutan.

---

# BAB II GAMBARAN UMUM LOKASI KERJA PRAKTIK

## 2.1 Deskripsi Umum Rumah BUMN Makassar

Rumah BUMN Makassar merupakan lokasi kerja praktik yang menjadi konteks penggunaan sistem absensi berbasis web ini. Berdasarkan konteks umum, Rumah BUMN berperan sebagai wadah pendampingan UMKM, pengembangan kapasitas pelaku usaha, kegiatan pelatihan, digitalisasi, kurasi produk, dan pengembangan jejaring bisnis. Namun, data resmi mengenai profil kelembagaan Rumah BUMN Makassar tidak ditemukan pada repository sehingga uraian ini perlu dikonfirmasi dengan pihak instansi.

Dalam konteks sistem yang dianalisis, Rumah BUMN Makassar membutuhkan pengelolaan kehadiran peserta magang atau anggota internal secara lebih terdokumentasi. Sistem absensi berbasis web memberikan fasilitas login, absensi lokasi, foto bukti kehadiran, pengajuan izin, rekap, dan monitoring sehingga proses administrasi kehadiran dapat dilakukan secara lebih tertib.

## 2.2 Visi dan Misi Rumah BUMN Makassar

Visi dan misi resmi Rumah BUMN Makassar belum ditemukan pada repository. Bagian ini perlu dilengkapi berdasarkan dokumen resmi atau konfirmasi langsung dari pihak Rumah BUMN Makassar.

**Visi:** [Visi perlu dikonfirmasi dengan pihak Rumah BUMN Makassar]

**Misi:** [Misi perlu dikonfirmasi dengan pihak Rumah BUMN Makassar]

## 2.3 Tugas dan Fungsi Rumah BUMN Makassar

Tugas dan fungsi Rumah BUMN Makassar dalam laporan ini dipahami sebagai pusat pendampingan UMKM, pelatihan, digitalisasi, kurasi, akses pembiayaan, pengembangan bisnis, dan penguatan kapasitas pelaku usaha. Uraian tersebut perlu dikonfirmasi dengan pihak instansi karena repository tidak memuat dokumen profil resmi yang menjelaskan tugas dan fungsi secara formal.

Dalam kaitannya dengan kerja praktik, sistem absensi yang dikembangkan mendukung fungsi internal organisasi melalui pencatatan kehadiran peserta magang atau anggota internal. Dengan adanya data kehadiran yang terdokumentasi, pengelola dapat melakukan pemantauan, validasi, dan rekapitulasi secara lebih mudah.

## 2.4 Struktur Organisasi

Struktur organisasi Rumah BUMN Makassar belum ditemukan pada repository. Bagian ini perlu dilengkapi berdasarkan dokumen resmi dari instansi. Rekomendasi gambar yang perlu ditambahkan adalah **Gambar 2. Struktur Organisasi Rumah BUMN Makassar**.

---

# BAB III TINJAUAN PUSTAKA

## 3.1 Sistem Informasi Absensi

Sistem informasi absensi adalah sistem yang digunakan untuk mencatat, mengelola, dan menyajikan data kehadiran pengguna dalam suatu organisasi. Sistem ini umumnya memuat data jam masuk, jam keluar, status kehadiran, izin, sakit, dan rekapitulasi periode tertentu. Pada sistem Rumah BUMN Makassar, absensi tidak hanya dicatat dalam bentuk waktu, tetapi juga dilengkapi koordinat lokasi dan foto bukti.

Relevansi sistem informasi absensi pada proyek ini terlihat dari tabel `attendances`, halaman `/absensi`, `/riwayat`, `/admin/verifikasi`, dan `/admin/rekap`. Data kehadiran menjadi dasar bagi dashboard, export, analytics, dan monitoring pimpinan.

## 3.2 Aplikasi Web

Aplikasi web adalah perangkat lunak yang diakses melalui browser dan dapat berjalan pada berbagai perangkat tanpa instalasi aplikasi native. Aplikasi web memudahkan distribusi, pemeliharaan, dan pembaruan karena logika sistem berada pada server dan client browser. Sistem ini menggunakan Next.js sehingga halaman, API, dan rendering dapat dikelola dalam satu proyek.

Pada sistem absensi Rumah BUMN Makassar, aplikasi web memungkinkan peserta melakukan absensi melalui perangkat yang memiliki browser, GPS, dan kamera. Administrator dan pimpinan juga dapat mengakses dashboard pengelolaan melalui browser.

## 3.3 Visual Studio Code

Visual Studio Code merupakan editor kode yang banyak digunakan untuk pengembangan aplikasi web. Editor ini mendukung TypeScript, JavaScript, linting, terminal, extension, dan integrasi version control. Dalam konteks kerja praktik, VSCode digunakan sebagai lingkungan analisis dan pengembangan repository.

Penggunaan VSCode relevan karena struktur proyek Next.js, TypeScript, komponen React, route handler, dan migration SQL dapat diperiksa secara terintegrasi. Analisis repository ini juga dilakukan dengan membaca file konfigurasi dan source code yang tersusun dalam folder proyek.

## 3.4 Next.js

Next.js adalah framework React yang mendukung routing, server component, client component, API route atau route handler, middleware, dan optimasi build. Repository menggunakan Next.js 16 App Router, terlihat dari struktur `src/app`, route group `(auth)` dan `(dashboard)`, serta route handler pada `src/app/api`.

Pada sistem ini, Next.js berperan sebagai kerangka utama yang menghubungkan halaman frontend dengan service layer. Route handler seperti `/api/attendance/check-in`, `/api/leave`, dan `/api/holidays` menangani proses server-side yang memerlukan autentikasi dan akses database.

## 3.5 React

React adalah library JavaScript untuk membangun antarmuka pengguna berbasis komponen. React digunakan pada repository melalui file `.tsx`, state management lokal, hooks, dan komponen reusable seperti `DashboardLayout`, `Sidebar`, `CameraCapture`, dan `ProtectedRoute`.

Relevansi React pada sistem ini terlihat dari pemisahan tampilan menjadi komponen. Contohnya, proses absensi dipecah menjadi validasi lokasi, kamera, proses upload, dan status sukses sehingga alur pengguna lebih mudah dikelola.

## 3.6 TypeScript

TypeScript adalah superset JavaScript yang menambahkan sistem tipe statis. Repository menggunakan TypeScript dengan konfigurasi strict pada `tsconfig.json`, serta mendefinisikan tipe penting seperti `UserRole`, `Attendance`, `LeaveRequest`, `Profile`, dan `GPSPosition` pada `src/types/database.ts`.

Penggunaan TypeScript membantu menjaga konsistensi struktur data, terutama karena aplikasi berinteraksi dengan tabel Supabase yang memiliki banyak status dan relasi. Tipe role dan status membantu mengurangi kesalahan penggunaan nilai string pada fitur autentikasi, absensi, dan izin.

## 3.7 Tailwind CSS dan shadcn/ui

Tailwind CSS adalah framework utility-first untuk styling antarmuka. Repository memakai Tailwind CSS v4 dan konfigurasi shadcn/ui pada `components.json`. Komponen UI seperti button, card, table, select, badge, dialog, dan toast berada pada `src/components/ui`.

Pada sistem absensi, Tailwind dan shadcn/ui digunakan untuk membangun dashboard, tabel rekap, form pengajuan izin, dialog preview foto, navigasi sidebar, dan tampilan responsif. Pendekatan ini mempercepat pembuatan antarmuka yang konsisten.

## 3.8 Supabase

Supabase adalah platform backend yang menyediakan PostgreSQL, Auth, Storage, Realtime, dan Row Level Security. Repository menggunakan `@supabase/ssr` dan `@supabase/supabase-js` untuk client browser, server client, middleware, dan service role pada route handler tertentu.

Supabase menjadi fondasi data dan autentikasi sistem. Auth digunakan untuk login/register, PostgreSQL menyimpan profil dan data absensi, Storage menyimpan foto/lampiran, sedangkan Realtime digunakan untuk notifikasi dan pembaruan data tertentu.

## 3.9 PostgreSQL

PostgreSQL adalah sistem manajemen basis data relasional. Pada proyek ini PostgreSQL digunakan melalui Supabase dengan tabel `profiles`, `attendances`, `leave_requests`, `notifications`, `holidays`, dan `deletion_logs`. Relasi antar tabel dibangun dengan foreign key, indeks, constraint, dan unique constraint.

Penggunaan PostgreSQL relevan karena data absensi membutuhkan struktur relasional yang jelas, misalnya satu user memiliki banyak attendance, satu user memiliki banyak leave request, dan beberapa field approval mengarah kembali ke user yang bertindak sebagai reviewer.

## 3.10 Authentication dan Authorization

Authentication adalah proses memastikan identitas pengguna, sedangkan authorization adalah proses menentukan hak akses setelah pengguna terautentikasi. Repository menggunakan Supabase Auth untuk autentikasi dan role pada tabel `profiles` untuk otorisasi.

Sistem login menggunakan username yang dipetakan menjadi email internal, lalu melakukan sign-in melalui Supabase Auth. Setelah sesi valid, sistem mengambil profile dan role untuk menentukan menu, akses halaman, dan aksi yang boleh dilakukan.

## 3.11 Role-Based Access Control

Role-Based Access Control atau RBAC adalah pendekatan pembatasan akses berdasarkan role pengguna. Repository memiliki tiga role utama: `peserta_magang`, `administrator_sistem`, dan `pimpinan_sistem`.

RBAC diterapkan melalui `ProtectedRoute`, filtering menu sidebar, pengecekan role pada API, dan RLS Supabase. Pimpinan memiliki akses approval final dan manajemen user, administrator memiliki akses verifikasi/rekap/kelola izin, sedangkan peserta berfokus pada absensi dan pengajuan izin.

## 3.12 Geolocation API

Geolocation API adalah API browser untuk memperoleh lokasi perangkat pengguna. Pada repository, API ini digunakan melalui `navigator.geolocation.getCurrentPosition` dengan opsi akurasi tinggi, timeout, dan validasi tambahan.

Sistem menggunakan Geolocation API untuk memastikan pengguna berada di area valid ketika melakukan absensi. Untuk pengajuan izin, lokasi juga diambil sebagai metadata bukti izin, tetapi tanpa batas radius kantor.

## 3.13 Validasi Radius dan Haversine Formula

Validasi radius dilakukan dengan menghitung jarak antara koordinat pengguna dan koordinat kantor. Repository menggunakan fungsi `calculateDistance` pada `gps-validator.ts` dengan rumus Haversine yang menghitung jarak antar dua titik berdasarkan latitude dan longitude.

Validasi radius dilakukan di client untuk memberikan feedback awal dan di server pada endpoint check-in/check-out untuk mencegah manipulasi sederhana dari sisi client. Konfigurasi lokasi kantor dan radius diambil dari environment variable.

## 3.14 Media Capture/Web Camera API

Media Capture API memungkinkan browser mengakses kamera perangkat melalui `navigator.mediaDevices.getUserMedia`. Sistem menggunakan API ini pada `CameraCapture.tsx` untuk membuka kamera depan atau belakang, mengambil gambar, dan menghasilkan blob JPEG.

Fitur kamera relevan karena absensi membutuhkan bukti visual. Komponen kamera menyediakan retry, switch camera, preview, retake, dan confirm photo sebelum foto dikirim ke server.

## 3.15 Watermark Foto

Watermark foto adalah penambahan informasi visual pada gambar untuk memperkuat konteks bukti. Pada repository, watermark dibuat menggunakan HTML Canvas sebelum foto dikirim ke API. Informasi yang ditambahkan meliputi label absensi, tanggal, waktu WITA, lokasi terdekat, nama pengguna, posisi, dan teks Rumah BUMN Makassar.

Watermark membantu administrator memeriksa konteks foto tanpa membuka metadata teknis. Namun, watermark dibuat di client sehingga tetap perlu didukung validasi server dan kebijakan audit untuk meningkatkan keandalan bukti.

## 3.16 Export Excel/CSV

Export data adalah proses menghasilkan file rekap agar dapat digunakan di luar aplikasi. Repository memiliki export CSV manual dan export Excel dengan `exceljs` serta `file-saver`. Export Excel juga mencoba mengambil foto dari URL dan menempatkannya pada worksheet.

Export ini relevan untuk kebutuhan administrasi Rumah BUMN Makassar karena data absensi dapat diserahkan sebagai laporan bulanan atau arsip internal. Export PDF belum ditemukan pada repository.

## 3.17 Deployment Vercel

Vercel adalah platform deployment yang mendukung aplikasi Next.js dan cron job. Repository memiliki `vercel.json` dengan dua cron endpoint: auto absent dan weekly cleanup.

Deployment Vercel relevan karena aplikasi Next.js dapat dijalankan sebagai layanan web production, sementara endpoint cron dapat digunakan untuk proses terjadwal seperti penandaan tanpa keterangan dan cleanup data. Nilai environment production harus dikonfigurasi dengan aman.

---

# BAB IV PELAKSANAAN KEGIATAN KERJA PRAKTIK

## 4.1 Analisis Kebutuhan

### 4.1.1 Kebutuhan Fungsional

Berdasarkan hasil analisis repository, kebutuhan fungsional sistem adalah:

1. Pengguna dapat melakukan register dengan username, password, data identitas, universitas, jurusan, semester, divisi, jabatan, kontak, alamat, dan data tambahan lain.
2. Pengguna dapat login menggunakan username dan password melalui Supabase Auth.
3. Sistem membedakan role `peserta_magang`, `administrator_sistem`, dan `pimpinan_sistem`.
4. Peserta dan administrator dapat melakukan check-in dan check-out dengan validasi lokasi GPS.
5. Sistem mengambil foto selfie melalui kamera browser dan menambahkan watermark sebelum upload.
6. Sistem menolak absensi di luar radius, pada akhir pekan, pada hari libur aktif, sebelum jam buka, sesudah jam tutup, atau saat pengguna memiliki izin yang memblokir absensi.
7. Sistem mencatat keterlambatan check-in setelah 08.00 WITA.
8. Pengguna dapat melihat riwayat absensi bulanan dan statistik status.
9. Pengguna dapat mengajukan izin/sakit, termasuk izin sementara berbasis jam.
10. Izin mewajibkan foto bukti dengan metadata GPS, sedangkan sakit mendukung lampiran opsional.
11. Administrator dapat memverifikasi atau melakukan hold terhadap pengajuan izin.
12. Pengguna dapat mengedit ulang pengajuan yang berstatus hold.
13. Pimpinan dapat memberikan approval atau reject final.
14. Sistem membuat data attendance izin/sakit jika pengajuan disetujui dan memengaruhi absensi.
15. Administrator dan pimpinan dapat melihat verifikasi absensi harian.
16. Administrator dan pimpinan dapat melihat rekap, filter data, preview foto, dan export CSV/Excel.
17. Pimpinan dapat mengelola pengguna, role, divisi, jabatan, dan menghapus user.
18. Administrator dan pimpinan dapat mengatur hari libur.
19. Sistem menyediakan analytics kehadiran.
20. Sistem menyediakan notifikasi realtime untuk status pengajuan.
21. Sistem memiliki cron auto absent dan weekly cleanup.

### 4.1.2 Kebutuhan Non-Fungsional

Kebutuhan non-fungsional meliputi keamanan autentikasi dan otorisasi, integritas data absensi, kemudahan penggunaan pada perangkat mobile, responsivitas halaman, performa query, reliabilitas upload foto, serta perlindungan data pribadi. Sistem telah menggunakan session Supabase, RLS, role check, middleware, validasi server, dan pembatasan akses halaman. Namun, beberapa aspek masih perlu diperkuat, seperti pengelolaan secret, pembatasan endpoint debug, kebijakan bucket foto, backup data, dan pengujian otomatis.

## 4.2 Gambaran Umum Sistem

Sistem Absensi Rumah BUMN Makassar adalah aplikasi web berbasis Next.js yang digunakan oleh tiga kelompok pengguna. Peserta magang menggunakan sistem untuk melakukan absensi, melihat riwayat, mengajukan izin/sakit, dan mengelola profil. Administrator menggunakan sistem untuk memeriksa data absensi, melakukan rekap, mengatur hari libur, memverifikasi pengajuan izin, dan melihat analytics. Pimpinan menggunakan sistem untuk monitoring realtime, approval final izin, rekap, analytics, hari libur, dan manajemen pengguna.

Alur absensi dimulai dari login, pengambilan profile, pemilihan check-in atau check-out, validasi lokasi, pengambilan foto, pembuatan watermark, pengiriman ke API, upload ke Supabase Storage, dan penyimpanan metadata ke tabel `attendances`. Alur izin dimulai dari pengajuan, validasi tanggal/jam/lampiran/lokasi bukti, penyimpanan ke `leave_requests`, notifikasi admin/pimpinan, verifikasi admin, dan approval pimpinan.

Rekomendasi gambar: **Gambar 3. Arsitektur Sistem Absensi** yang dapat dibuat dari `docs/assets/diagram-arsitektur-sistem.mmd`.

**Tabel 1. Teknologi yang Digunakan**

| No | Kategori | Teknologi | Fungsi |
|---:|---|---|---|
| 1 | Framework | Next.js 16 App Router | Routing halaman, route handler API, middleware, dan build aplikasi. |
| 2 | UI Library | React 19 | Pembangunan antarmuka berbasis komponen. |
| 3 | Bahasa | TypeScript | Tipe statis untuk frontend, API, hooks, dan utilitas. |
| 4 | Styling | Tailwind CSS v4 | Styling utility-first dan responsivitas. |
| 5 | Komponen UI | shadcn/ui, Radix UI | Button, card, dialog, table, select, toast, dan komponen dasar lain. |
| 6 | Backend-as-a-Service | Supabase | Auth, PostgreSQL, Storage, Realtime, dan RLS. |
| 7 | Database | PostgreSQL | Penyimpanan profiles, attendances, leave requests, notifications, holidays. |
| 8 | Lokasi | Browser Geolocation API | Pengambilan koordinat dan akurasi GPS. |
| 9 | Kamera | MediaDevices API, Canvas | Capture foto dan pembuatan watermark. |
| 10 | Reverse Geocode | Nominatim/OpenStreetMap | Menghasilkan nama lokasi dari koordinat. |
| 11 | Grafik | Recharts | Visualisasi analytics kehadiran. |
| 12 | Export | ExcelJS, FileSaver, CSV Blob | Export rekap absensi ke Excel dan CSV. |
| 13 | Deployment | Vercel | Hosting aplikasi dan cron job. |

**Tabel 4. Hak Akses Pengguna**

| Role | Hak Akses | Halaman/Fitur yang Bisa Diakses |
|---|---|---|
| `peserta_magang` | Absensi, riwayat, pengajuan izin/sakit, daftar peserta, profil. | `/dashboard`, `/peserta`, `/absensi`, `/riwayat`, `/izin`, `/izin/pengajuan`, `/profile`. |
| `administrator_sistem` | Fitur peserta tertentu, verifikasi tampilan absensi, rekap, hari libur, verifikasi/hold izin, analytics. | `/dashboard`, `/peserta`, `/absensi`, `/riwayat`, `/izin`, `/profile`, `/admin/verifikasi`, `/admin/rekap`, `/admin/holidays`, `/admin/izin`, `/admin/analytics`. |
| `pimpinan_sistem` | Monitoring, rekap, hari libur, approval final izin, kelola user, analytics. Pimpinan tidak wajib absensi. | `/dashboard`, `/peserta`, `/profile`, `/admin/verifikasi`, `/admin/rekap`, `/admin/holidays`, `/admin/approval`, `/admin/users`, `/admin/analytics`. |

## 4.3 Struktur Proyek

**Tabel 2. Struktur Proyek**

| No | Path/Folder | Fungsi |
|---:|---|---|
| 1 | `src/app` | App Router Next.js untuk halaman dan API. |
| 2 | `src/app/(auth)` | Halaman login dan register. |
| 3 | `src/app/(dashboard)` | Halaman setelah login. |
| 4 | `src/app/api` | Route handler backend. |
| 5 | `src/components/attendance` | Validasi lokasi, kamera, watermark, submit absensi. |
| 6 | `src/components/layout` | Layout dashboard, navbar, sidebar, footer. |
| 7 | `src/components/shared` | Komponen proteksi, loading, dialog, popup. |
| 8 | `src/components/ui` | Komponen UI shadcn/Radix. |
| 9 | `src/hooks` | Hooks auth, attendance, geolocation, notification. |
| 10 | `src/contexts` | Auth context dan state profile. |
| 11 | `src/lib/supabase` | Supabase client browser/server/middleware. |
| 12 | `src/utils` | Utilitas GPS, tanggal, aturan absensi, izin, reverse geocode. |
| 13 | `src/types` | Definisi tipe data. |
| 14 | `supabase` | Schema, migration, RLS, storage policy. |
| 15 | `public` | Asset publik aplikasi. |
| 16 | `scripts` | Script seed dan generator laporan. |

## 4.4 Perancangan Basis Data

### 4.4.1 Entitas Database

**Tabel 3. Entitas Database**

| No | Entitas/Tabel | Field Penting | Fungsi |
|---:|---|---|---|
| 1 | `profiles` | `id`, `username`, `full_name`, `role`, `division`, `position`, `avatar_url`, `instagram_username`, `password_changed_at` | Menyimpan identitas dan role aplikasi. |
| 2 | `attendances` | `user_id`, `date`, `check_in_time`, `check_out_time`, `check_in_photo`, `check_out_photo`, koordinat, `status`, `is_late`, `late_minutes`, `auto_marked` | Menyimpan absensi harian. |
| 3 | `leave_requests` | `user_id`, `type`, `request_mode`, `start_date`, `end_date`, `start_time`, `end_time`, `duration_minutes`, `affects_attendance`, `attachment_url`, `status`, field approval, field bukti GPS | Menyimpan pengajuan izin/sakit. |
| 4 | `notifications` | `user_id`, `type`, `title`, `message`, `reference_id`, `is_read` | Menyimpan notifikasi pengguna. |
| 5 | `holidays` | `date`, `note`, `active`, `created_by` | Menyimpan hari libur yang menutup absensi. |
| 6 | `deletion_logs` | `deleted_at`, `records_deleted`, `status`, `error_message` | Mencatat hasil cleanup. |
| 7 | Storage buckets | `attendance-photos`, `leave-attachments`, `profile-avatars` | Menyimpan foto absensi, lampiran izin, dan avatar. |

### 4.4.2 Relasi Antar Data

Relasi utama sistem dimulai dari `auth.users` yang dikelola Supabase Auth. Setiap user memiliki satu record `profiles`. Tabel `attendances` memiliki relasi many-to-one ke `profiles`, sedangkan `leave_requests` juga memiliki relasi many-to-one ke `profiles` sebagai pemohon. Field approval seperti `hold_by`, `verified_by`, `approved_by`, dan `rejected_by` mengarah kembali ke `profiles` sebagai reviewer.

Tabel `notifications` menyimpan pesan untuk user tertentu dan dapat mengacu pada `leave_requests` melalui `reference_id`. Tabel `holidays` menyimpan kalender libur dan memiliki `created_by` yang mengarah pada profile pembuat. Rekomendasi gambar ERD tersedia pada `docs/assets/diagram-erd.mmd`.

### 4.4.3 Penyimpanan File

Foto check-in dan check-out disimpan di bucket `attendance-photos`. Lampiran izin/sakit dan bukti izin disimpan di bucket `leave-attachments`. Avatar profil disimpan di bucket `profile-avatars`. Berdasarkan migration, beberapa bucket bersifat public sehingga URL dapat dibaca langsung. Hal ini memudahkan preview foto, tetapi perlu ditinjau dari sisi privasi.

## 4.5 Implementasi Frontend

**Tabel 5. Halaman Frontend**

| No | Route | Fungsi | Role |
|---:|---|---|---|
| 1 | `/login` | Login username/password. | Publik |
| 2 | `/register` | Registrasi peserta. | Publik |
| 3 | `/dashboard` | Dashboard peserta/admin atau monitoring pimpinan. | Semua login |
| 4 | `/peserta` | Daftar anggota dan detail profil. | Semua login |
| 5 | `/absensi` | Pilihan check-in/check-out. | Peserta, administrator |
| 6 | `/absensi/check-in` | Proses check-in. | Peserta, administrator |
| 7 | `/absensi/check-out` | Proses check-out. | Peserta, administrator |
| 8 | `/riwayat` | Riwayat absensi bulanan. | Peserta, administrator |
| 9 | `/izin` | Riwayat pengajuan izin/sakit. | Peserta, administrator |
| 10 | `/izin/pengajuan` | Form pengajuan izin/sakit. | Peserta, administrator |
| 11 | `/profile` | Profil dan keamanan akun. | Semua login |
| 12 | `/admin/verifikasi` | Pemeriksaan absensi harian. | Administrator, pimpinan |
| 13 | `/admin/rekap` | Rekap dan export absensi. | Administrator, pimpinan |
| 14 | `/admin/holidays` | Pengaturan hari libur. | Administrator, pimpinan |
| 15 | `/admin/izin` | Verifikasi/hold izin. | Administrator |
| 16 | `/admin/approval` | Approval final izin. | Pimpinan |
| 17 | `/admin/users` | Kelola pengguna. | Pimpinan |
| 18 | `/admin/analytics` | Analytics kehadiran. | Administrator, pimpinan |

### 4.5.1 Halaman Login

Halaman `/login` menerima username dan password. Username dinormalisasi menjadi huruf kecil, lalu dipetakan menjadi kandidat email internal melalui helper auth email. Jika login langsung gagal, halaman mencoba endpoint `/api/auth/resolve-email` untuk mencari email aktual pada Supabase Auth. Setelah berhasil, user diarahkan ke dashboard.

Screenshot yang disarankan: **Gambar 5. Halaman Login**.

### 4.5.2 Halaman Register

Halaman `/register` menyediakan form pendaftaran lengkap yang memuat nama, username, password, universitas, jurusan, semester, tempat/tanggal lahir, gender, nomor WhatsApp, alamat, divisi, jabatan, dan Instagram. Username dicek otomatis melalui `/api/auth/check-username`. Setelah valid, sistem membuat akun Supabase Auth dan record `profiles` dengan role default `peserta_magang`.

Screenshot yang disarankan: **Gambar 6. Halaman Register**.

### 4.5.3 Dashboard Peserta

Dashboard peserta menampilkan sapaan, tanggal, jam WITA, status absensi hari ini, tombol check-in/check-out sesuai kondisi, statistik bulanan, dan shortcut ke riwayat serta pengajuan izin/sakit. Dashboard juga membaca hari libur untuk menampilkan mode libur dan memblokir absensi.

Screenshot yang disarankan: **Gambar 7. Dashboard Peserta**.

### 4.5.4 Dashboard Pimpinan

Dashboard pimpinan berbeda dari dashboard peserta. Pimpinan tidak diwajibkan melakukan absensi dan halaman menampilkan monitoring realtime hari ini, termasuk jumlah hadir, izin, sakit, dan tanpa keterangan untuk semua non-pimpinan. Data dapat di-refresh dan diperbarui berkala.

Screenshot yang disarankan: **Gambar 8. Dashboard Pimpinan**.

### 4.5.5 Halaman Check-in dan Check-out

Halaman `/absensi` menampilkan pilihan absensi masuk dan absensi keluar. Check-in dinonaktifkan jika sudah check-in, hari libur, akhir pekan, waktu tidak valid, atau status hari ini izin/sakit. Check-out hanya tersedia setelah check-in dan sebelum check-out dilakukan. Halaman detail `/absensi/check-in` dan `/absensi/check-out` menjalankan tahapan lokasi, kamera, processing, dan success.

Screenshot yang disarankan: **Gambar 9. Halaman Check-in dan Check-out**.

### 4.5.6 Halaman Riwayat Absensi

Halaman `/riwayat` menampilkan filter bulan dan tahun, statistik total hadir, izin, sakit, dan tanpa keterangan, serta tabel absensi. Foto check-in dan check-out dapat dipreview dalam dialog dan diunduh.

Screenshot yang disarankan: **Gambar 11. Riwayat Absensi**.

### 4.5.7 Halaman Izin dan Pengajuan Izin/Sakit

Halaman `/izin` menampilkan riwayat pengajuan dan status bertingkat. Jika pengajuan di-hold, pengguna dapat mengedit dan mengirim ulang. Halaman `/izin/pengajuan` menyediakan form izin harian, izin sementara, dan sakit. Izin mewajibkan foto bukti dengan GPS, sedangkan sakit mendukung lampiran opsional.

Screenshot yang disarankan: **Gambar 12. Pengajuan Izin atau Sakit**.

### 4.5.8 Dashboard Admin dan Verifikasi Absensi

Halaman `/admin/verifikasi` menampilkan data absensi berdasarkan tanggal, filter divisi, pencarian nama, status, ketepatan waktu, dan foto check-in/check-out. Berdasarkan kode, halaman ini berfungsi sebagai pemeriksaan/verifikasi visual data, bukan endpoint approval attendance yang mengubah status.

Screenshot yang disarankan: **Gambar 13. Verifikasi Absensi Admin**.

### 4.5.9 Approval Pimpinan

Halaman `/admin/approval` digunakan oleh `pimpinan_sistem` untuk memberikan approval atau reject final terhadap pengajuan yang sudah diverifikasi admin. Jika disetujui dan berdampak pada absensi, API membuat atau memperbarui record attendance menjadi izin atau sakit.

Screenshot yang disarankan: **Gambar 14. Approval Izin Pimpinan**.

### 4.5.10 Rekapitulasi dan Export Data

Halaman `/admin/rekap` menyediakan filter tanggal, filter divisi, pencarian, preview foto, export CSV, dan export Excel dengan foto. Export Excel menggunakan ExcelJS dan FileSaver. Export PDF belum ditemukan pada repository.

Screenshot yang disarankan: **Gambar 15. Rekap dan Export Absensi**.

### 4.5.11 Manajemen Peserta/User

Halaman `/admin/users` hanya dapat diakses pimpinan. Halaman ini menampilkan daftar user, pencarian, edit role/divisi/jabatan, dan hapus user. Penghapusan user dilakukan melalui API server-side agar dapat menghapus data Auth, profile, attendance, leave request, dan file storage.

Screenshot yang disarankan: **Gambar 18. Kelola Pengguna**.

### 4.5.12 Komponen UI dan Responsivitas

Komponen UI menggunakan shadcn/Radix dan Tailwind. Banyak halaman menyediakan tampilan tabel desktop dan card mobile, misalnya riwayat absensi dan kelola pengguna. Sidebar memfilter menu berdasarkan role dan menyediakan tampilan mobile dengan overlay.

## 4.6 Implementasi Backend atau Service Layer

**Tabel 6. Endpoint/Fungsi Backend**

| No | Endpoint/Fungsi | Method | Input | Output | Kegunaan |
|---:|---|---|---|---|---|
| 1 | `/api/attendance/check-in` | POST | Foto, latitude, longitude | Success, URL foto, status terlambat | Mencatat absensi masuk. |
| 2 | `/api/attendance/check-out` | POST | Foto, latitude, longitude | Success, URL foto | Mencatat absensi keluar. |
| 3 | `/api/leave` | GET | `status`, `all` | Data leave request | Mengambil pengajuan user/admin. |
| 4 | `/api/leave` | POST | Form izin/sakit | Success dan dampak absensi | Membuat pengajuan. |
| 5 | `/api/leave` | PATCH | ID, action, catatan | Success | Verify/hold/approve/reject. |
| 6 | `/api/leave/[id]/edit` | PATCH | Form edit | Success | Edit pengajuan hold. |
| 7 | `/api/holidays` | GET/POST/DELETE | Tanggal/range/note | Data holiday/success | Mengelola hari libur. |
| 8 | `/api/notifications` | GET/PATCH | Query/read flags | Notifications/success | Notifikasi user. |
| 9 | `/api/location/reverse` | GET | Latitude/longitude | Nama lokasi | Reverse geocode. |
| 10 | `/api/profile/avatar` | POST | File avatar/remove | URL avatar | Avatar profil. |
| 11 | `/api/profile/change-password` | PATCH | Password lama/baru | Success | Ubah password. |
| 12 | `/api/profile/change-username` | POST/PATCH | Username | Available/update | Cek dan ubah username. |
| 13 | `/api/auth/check-username` | POST | Username | Available/reason | Cek username register. |
| 14 | `/api/auth/resolve-email` | POST | Username | Email/null | Resolve email Auth. |
| 15 | `/api/auth/delete-user` | DELETE | User ID | Success | Hapus user oleh pimpinan. |
| 16 | `/api/cron/auto-absent` | POST | Bearer `CRON_SECRET` | Stats | Tandai tanpa keterangan. |
| 17 | `/api/cron/weekly-cleanup` | POST/GET | Bearer `CRON_SECRET` | Stats/status | Cleanup dan health check. |

## 4.7 Implementasi Autentikasi dan Otorisasi

Autentikasi menggunakan Supabase Auth. Register membuat email internal dari username, lalu membuat record `profiles`. Login menggunakan username dan password, bukan email manual. Middleware `src/middleware.ts` memanggil helper Supabase untuk mengecek session, mengarahkan protected route ke `/login`, dan mengarahkan root ke dashboard atau login sesuai status autentikasi.

Otorisasi dilakukan melalui role pada `profiles`. Komponen `ProtectedRoute` mencegah akses halaman yang tidak sesuai role dan mengarahkan user kembali ke dashboard. Route handler tertentu juga melakukan pengecekan role, misalnya endpoint holidays hanya untuk admin/pimpinan, delete user hanya untuk pimpinan, dan approval izin dibatasi sesuai tahap role.

## 4.8 Implementasi Absensi Berbasis Lokasi

Sistem mengambil latitude, longitude, akurasi, dan timestamp dari browser. Fungsi `getCurrentPosition` memastikan browser mendukung Geolocation API dan berjalan pada secure context. Sistem melakukan beberapa percobaan pengambilan lokasi dengan konfigurasi berbeda agar lebih tahan terhadap kondisi perangkat.

Setelah koordinat diperoleh, sistem menghitung jarak terhadap lokasi kantor menggunakan Haversine. Validasi ini dilakukan pada client dan server. Server menolak check-in/check-out apabila jarak melebihi radius, kecuali `NEXT_PUBLIC_TESTING_MODE` aktif. Sistem juga memblokir absensi pada akhir pekan, hari libur aktif, sebelum 06.00 WITA, dan setelah 21.00 WITA.

## 4.9 Implementasi Selfie dan Watermark

Fitur selfie menggunakan `navigator.mediaDevices.getUserMedia` dan HTML Canvas. Komponen `CameraCapture` mendukung pemilihan kamera depan/belakang, preview, retake, dan confirm. Ketika foto diambil, gambar video digambar ke canvas, lalu watermark ditambahkan.

Watermark memuat label `ABSENSI MASUK`, `ABSENSI KELUAR`, atau `BUKTI IZIN`, tanggal, waktu WITA, nama lokasi hasil reverse geocode, nama pengguna, posisi pengguna, dan teks Rumah BUMN Makassar. Foto dikonversi menjadi blob JPEG dan dikirim ke API. README menyebut watermark server-side dengan Sharp, tetapi implementasi yang ditemukan adalah watermark client-side canvas.

## 4.10 Implementasi Verifikasi dan Approval

Verifikasi absensi pada `/admin/verifikasi` berupa pemeriksaan data dan foto absensi. Halaman ini menampilkan filter tanggal, divisi, pencarian, status, ketepatan waktu, dan foto. Belum ditemukan endpoint khusus untuk mengubah status absensi melalui halaman ini.

Approval pengajuan izin memiliki workflow lebih jelas. Peserta mengirim pengajuan dengan status `pending_verifikasi`. Administrator dapat melakukan `verify` sehingga status menjadi `verified`, atau `hold` agar peserta memperbaiki pengajuan. Pimpinan dapat melakukan `approve` atau `reject` terhadap pengajuan verified. Jika approve dan `affects_attendance=true`, sistem melakukan upsert ke tabel `attendances`.

## 4.11 Implementasi Rekapitulasi dan Export Data

Rekapitulasi dilakukan pada halaman `/admin/rekap`. Data attendance dan leave request approved diambil sesuai rentang tanggal. Sistem menyusun catatan izin/sakit, status, ketepatan waktu, foto masuk, dan foto keluar. Filter tersedia berdasarkan tanggal, divisi, dan kata kunci.

Export CSV dibuat secara manual dengan Blob. Export Excel menggunakan ExcelJS, menyusun header, baris data, border, tinggi baris, serta menempatkan foto absensi ke worksheet jika URL foto dapat diambil. Export PDF belum ditemukan pada repository.

## 4.12 Implementasi Dashboard dan Monitoring

Dashboard peserta menampilkan status absensi hari ini, jam check-in/check-out, status libur, dan statistik bulan berjalan. Dashboard pimpinan menampilkan monitoring realtime hari ini untuk pengguna non-pimpinan: hadir, izin, sakit, dan tanpa keterangan. Halaman analytics menampilkan total peserta, total kehadiran, user izin, user sakit, tren harian, distribusi status, statistik divisi, dan top performer.

## 4.13 Implementasi Development dan Deployment

Perintah lokal:

```bash
npm install
npm run dev
```

Perintah production:

```bash
npm run build
npm run start
```

Environment variable yang dibutuhkan meliputi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_OFFICE_LATITUDE`, `NEXT_PUBLIC_OFFICE_LONGITUDE`, `NEXT_PUBLIC_OFFICE_RADIUS`, `NEXT_PUBLIC_TESTING_MODE`, `NEXT_PUBLIC_AUTH_EMAIL_DOMAIN`, `NEXT_PUBLIC_LEGACY_AUTH_EMAIL_DOMAIN`, dan `CRON_SECRET`. Nilai aktual tidak dicantumkan untuk menjaga keamanan.

Deployment production diarahkan ke Vercel. File `vercel.json` mengatur cron `/api/cron/auto-absent` dan `/api/cron/weekly-cleanup`. Kedua endpoint cron memerlukan Bearer `CRON_SECRET`.

## 4.14 Hasil Implementasi

Hasil implementasi yang ditemukan pada repository adalah:

1. Sistem login/register berbasis username dengan Supabase Auth.
2. Sistem role `peserta_magang`, `administrator_sistem`, dan `pimpinan_sistem`.
3. Absensi check-in/check-out dengan GPS, radius, validasi hari/jam, foto selfie, dan watermark.
4. Deteksi keterlambatan check-in.
5. Riwayat absensi bulanan dengan statistik dan foto.
6. Pengajuan izin/sakit, izin sementara, bukti foto izin dengan GPS, hold, edit ulang, verifikasi admin, dan approval pimpinan.
7. Dashboard peserta dan dashboard monitoring pimpinan.
8. Verifikasi/pemeriksaan absensi admin/pimpinan.
9. Rekap data absensi dengan export CSV dan Excel berfoto.
10. Analytics kehadiran dengan Recharts.
11. Pengaturan hari libur.
12. Manajemen pengguna oleh pimpinan.
13. Cron auto absent dan weekly cleanup.

## 4.15 Pengujian Sistem

Tidak ditemukan test otomatis pada repository. Tabel berikut adalah rancangan black-box testing yang perlu dijalankan pada tahap UAT.

**Tabel 7. Pengujian Black-box**

| No | Modul | Skenario Uji | Input | Hasil yang Diharapkan | Status |
|---:|---|---|---|---|---|
| 1 | Login | Login berhasil | Username dan password valid | User masuk ke dashboard sesuai role | Belum dijalankan |
| 2 | Logout | Logout berhasil | Klik keluar | Sesi berakhir dan user diarahkan ke login | Belum dijalankan |
| 3 | Check-in berhasil | User di dalam radius, foto valid | Koordinat valid dan foto | Attendance tersimpan, foto terupload, status hadir | Belum dijalankan |
| 4 | Check-in di luar radius | User di luar radius | Koordinat di luar radius | Sistem menolak dan menampilkan error jarak | Belum dijalankan |
| 5 | Check-out berhasil | Sudah check-in | Foto dan koordinat valid | Check-out time dan foto tersimpan | Belum dijalankan |
| 6 | Kamera ditolak | User menolak izin kamera | Permission denied | Sistem menampilkan pesan gagal akses kamera | Belum dijalankan |
| 7 | Riwayat absensi | Buka riwayat bulan tertentu | Bulan/tahun | Data absensi dan statistik tampil | Belum dijalankan |
| 8 | Verifikasi absensi | Admin membuka tanggal tertentu | Tanggal/filter | Data absensi dan foto tampil | Belum dijalankan |
| 9 | Approval pimpinan | Pimpinan approve izin verified | ID pengajuan | Status approved, attendance izin/sakit terbuat | Belum dijalankan |
| 10 | Export data | Admin export rekap | Rentang tanggal | File CSV/Excel berhasil diunduh | Belum dijalankan |
| 11 | Akses role ilegal | Peserta membuka `/admin/users` | URL admin users | Sistem redirect/menolak akses | Belum dijalankan |
| 12 | Data kosong | Filter tidak memiliki data | Filter tanggal/divisi | Sistem menampilkan empty state | Belum dijalankan |
| 13 | Pengajuan izin sementara | Durasi kurang/lebih 6 jam | Jam 08.00-17.00 | Dampak attendance sesuai ambang 6 jam | Belum dijalankan |
| 14 | Hari libur | Absensi pada holiday aktif | Tanggal libur | Absensi ditutup dengan alasan libur | Belum dijalankan |
| 15 | Auto absent | Cron hari kerja | Bearer `CRON_SECRET` | User tanpa attendance/leave ditandai tanpa keterangan | Belum dijalankan |

## 4.16 Kendala dan Batasan

**Tabel 8. Kendala dan Solusi**

| No | Kendala/Batasan | Dampak | Solusi/Rekomendasi |
|---:|---|---|---|
| 1 | GPS browser tidak selalu akurat | User valid bisa gagal absensi | Sediakan retry, panduan GPS, dan toleransi yang disepakati. |
| 2 | Izin kamera/lokasi bergantung browser | Absensi tidak dapat dilakukan tanpa permission | Berikan instruksi permission dan fallback prosedural. |
| 3 | Fake GPS masih mungkin | Validasi lokasi dapat dimanipulasi | Tambah audit log, deteksi anomali, dan verifikasi manual. |
| 4 | `NEXT_PUBLIC_TESTING_MODE` membypass radius | Risiko produksi jika aktif | Pastikan false pada production. |
| 5 | Foto bucket public | Privasi foto bergantung kerahasiaan URL | Pertimbangkan private bucket dan signed URL. |
| 6 | Seed script memuat service role hardcoded | Risiko keamanan serius | Rotasi key dan pindahkan ke environment. |
| 7 | Cleanup/delete-user memakai nama kolom foto yang tidak sesuai | File storage mungkin tidak terhapus | Ubah ke `check_in_photo` dan `check_out_photo`. |
| 8 | Test otomatis belum ada | Regresi sulit terdeteksi | Tambahkan unit, integration, dan E2E test. |
| 9 | Export PDF belum ditemukan | Format laporan PDF belum tersedia | Tambahkan fitur PDF jika dibutuhkan. |
| 10 | Struktur organisasi/visi misi belum ada di repo | Laporan administratif belum final | Konfirmasi ke pihak instansi. |

## 4.17 Kesimpulan Pelaksanaan

Pelaksanaan analisis menunjukkan bahwa repository telah memuat sistem absensi berbasis web yang cukup lengkap. Fitur utama seperti autentikasi, RBAC, absensi GPS, kamera, watermark, izin bertingkat, rekap, export, analytics, hari libur, dan cron telah ditemukan pada kode. Namun, beberapa aspek perlu diperbaiki sebelum produksi, terutama pengelolaan secret, konsistensi nama kolom, kebijakan privasi storage, endpoint debug, dan pengujian otomatis.

---

# BAB V PENUTUP

## 5.1 Kesimpulan

Berdasarkan hasil analisis repository, sistem absensi berbasis web pada Rumah BUMN Makassar telah dikembangkan menggunakan Next.js, React, TypeScript, Supabase, PostgreSQL, Supabase Storage, Tailwind CSS, dan beberapa library pendukung. Sistem ini memiliki fitur utama untuk mencatat kehadiran, memvalidasi lokasi, mengambil foto selfie, menambahkan watermark, mengelola izin/sakit, menyediakan rekap, dan menampilkan dashboard monitoring.

Sistem membantu digitalisasi proses absensi karena data kehadiran tersimpan secara terstruktur pada database dan dapat dipantau melalui halaman peserta, administrator, dan pimpinan. Validasi lokasi, foto, waktu, dan role memberikan dasar yang lebih kuat dibandingkan pencatatan manual, meskipun tetap memiliki batasan teknis seperti akurasi GPS dan potensi spoofing lokasi.

Fitur izin/sakit telah menerapkan alur bertingkat yang melibatkan peserta, administrator, dan pimpinan. Alur ini mendukung verifikasi, hold, edit ulang, approval, reject, notifikasi, serta integrasi ke data attendance apabila pengajuan disetujui.

Dari sisi pembelajaran, proyek ini memberikan pengalaman penerapan pengembangan aplikasi web modern, integrasi backend-as-a-service, desain database relasional, route handler API, autentikasi, otorisasi, file storage, pengolahan gambar client-side, export data, dan perancangan pengujian.

## 5.2 Saran

1. Rotasi seluruh kredensial yang pernah tertulis pada repository dan pindahkan pengelolaan secret ke environment yang aman.
2. Selaraskan nama kolom foto pada endpoint cleanup dan delete-user agar sesuai dengan schema `check_in_photo` dan `check_out_photo`.
3. Pastikan koordinat dan radius kantor pada environment production telah dikonfirmasi dengan pihak Rumah BUMN Makassar.
4. Nonaktifkan endpoint debug dan `NEXT_PUBLIC_TESTING_MODE` pada production.
5. Tambahkan audit log untuk aktivitas penting seperti login, absensi, perubahan role, approval izin, export, dan penghapusan data.
6. Pertimbangkan private storage bucket atau signed URL untuk foto absensi dan lampiran.
7. Tambahkan notifikasi WhatsApp/email jika dibutuhkan oleh alur operasional.
8. Tambahkan backup otomatis dan prosedur restore data.
9. Tambahkan pengujian otomatis untuk utilitas GPS, aturan absensi, izin, API, dan flow utama E2E.
10. Lengkapi dokumentasi admin/user serta screenshot aktual aplikasi.
11. Tambahkan analytics kehadiran yang lebih detail jika dibutuhkan, seperti tren keterlambatan, perbandingan divisi, dan export periodik.
12. Perkuat validasi anti-spoofing secara proporsional dengan kebutuhan operasional.

---

# DAFTAR PUSTAKA

Daftar pustaka eksternal belum dilengkapi karena laporan ini disusun terutama berdasarkan analisis repository. Referensi teknis yang digunakan sebagai dasar pembahasan repository meliputi:

1. `package.json`
2. `README.md`
3. `next.config.ts`
4. `vercel.json`
5. `tsconfig.json`
6. `components.json`
7. `supabase/schema.sql`
8. `supabase/migration_*.sql`
9. `src/app/**/*.tsx`
10. `src/app/api/**/route.ts`
11. `src/components/**/*.tsx`
12. `src/hooks/**/*.ts`
13. `src/lib/**/*.ts`
14. `src/utils/**/*.ts`
15. `src/types/database.ts`
16. `UAT-Sistem-Absensi-Rumah-BUMN.md`

---

# LAMPIRAN

## Lampiran A. Daftar Screenshot

Daftar screenshot terdapat pada `docs/DAFTAR_SCREENSHOT_YANG_DIPERLUKAN.md`.

## Lampiran B. Diagram Arsitektur dan ERD

Diagram Mermaid tersedia pada:

- `docs/assets/diagram-arsitektur-sistem.mmd`
- `docs/assets/diagram-erd.mmd`

## Lampiran C. Catatan Keamanan

Nilai rahasia sistem tidak dicantumkan dalam laporan. Repository perlu ditinjau untuk memastikan tidak ada service role key, token, password, private key, atau nilai `.env` yang tersimpan dalam source control. Temuan hardcoded secret pada script seed harus ditindaklanjuti dengan rotasi credential dan penghapusan dari repository.

## Lampiran D. Placeholder Dokumen Administratif

Dokumen berikut perlu dilengkapi:

1. Surat pengantar kerja praktik.
2. Surat penerimaan atau bukti penempatan.
3. Logbook kegiatan.
4. Job description.
5. Dokumentasi kegiatan.
6. Hasil UAT yang telah ditandatangani.
