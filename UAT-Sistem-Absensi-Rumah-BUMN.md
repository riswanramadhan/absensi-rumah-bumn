# Dokumen User Acceptance Testing (UAT)
## Sistem Absensi Digital – Rumah BUMN Makassar

---

| Informasi | Detail |
|---|---|
| **Nama Sistem** | Sistem Absensi Digital Rumah BUMN Makassar |
| **Versi** | 1.0 |
| **Tanggal Dokumen** | 20 Februari 2026 |
| **Dibuat Oleh** | Tim Pengembang |
| **Status** | Draft |

---

## Daftar Isi

1. [Tujuan](#1-tujuan)
2. [Ruang Lingkup](#2-ruang-lingkup)
3. [Peran Pengguna](#3-peran-pengguna)
4. [Prasyarat Pengujian](#4-prasyarat-pengujian)
5. [Konvensi Status](#5-konvensi-status)
6. [Skenario Pengujian](#6-skenario-pengujian)
   - [UAT-01: Autentikasi](#uat-01-autentikasi)
   - [UAT-02: Dashboard](#uat-02-dashboard)
   - [UAT-03: Absensi (Check-in & Check-out)](#uat-03-absensi-check-in--check-out)
   - [UAT-04: Riwayat Absensi](#uat-04-riwayat-absensi)
   - [UAT-05: Pengajuan Izin / Sakit](#uat-05-pengajuan-izin--sakit)
   - [UAT-06: Profil Pengguna](#uat-06-profil-pengguna)
   - [UAT-07: Daftar Peserta](#uat-07-daftar-peserta)
   - [UAT-08: Admin – Verifikasi Kehadiran](#uat-08-admin--verifikasi-kehadiran)
   - [UAT-09: Admin – Rekap Bulanan](#uat-09-admin--rekap-bulanan)
   - [UAT-10: Admin – Kelola Pengajuan Izin](#uat-10-admin--kelola-pengajuan-izin)
   - [UAT-11: Pimpinan – Approval Final Izin](#uat-11-pimpinan--approval-final-izin)
   - [UAT-12: Pimpinan – Kelola Pengguna](#uat-12-pimpinan--kelola-pengguna)
   - [UAT-13: Pimpinan – Analitik Kehadiran](#uat-13-pimpinan--analitik-kehadiran)
7. [Ringkasan Hasil Pengujian](#7-ringkasan-hasil-pengujian)
8. [Tanda Tangan Persetujuan](#8-tanda-tangan-persetujuan)

---

## 1. Tujuan

Dokumen ini mendefinisikan skenario pengujian penerimaan pengguna (UAT) untuk memvalidasi bahwa Sistem Absensi Digital Rumah BUMN Makassar telah memenuhi seluruh kebutuhan fungsional sebelum diluncurkan secara resmi. Pengujian dilakukan oleh pengguna akhir (bukan tim developer) untuk memastikan sistem berfungsi sesuai ekspektasi bisnis.

---

## 2. Ruang Lingkup

Pengujian mencakup seluruh modul berikut:

| No | Modul | Aktor |
|---|---|---|
| 1 | Autentikasi (Login, Register, Logout) | Semua peran |
| 2 | Dashboard | Semua peran |
| 3 | Absensi Check-in & Check-out | Peserta Magang, Administrator Sistem |
| 4 | Riwayat Absensi | Peserta Magang, Administrator Sistem |
| 5 | Pengajuan Izin / Sakit | Peserta Magang, Administrator Sistem |
| 6 | Profil Pengguna | Semua peran |
| 7 | Daftar Peserta | Semua peran |
| 8 | Verifikasi Kehadiran Harian | Administrator Sistem, Pimpinan Sistem |
| 9 | Rekap Bulanan & Export Excel | Administrator Sistem, Pimpinan Sistem |
| 10 | Kelola Pengajuan Izin (Verifikasi/Hold) | Administrator Sistem |
| 11 | Approval Final Izin | Pimpinan Sistem |
| 12 | Kelola Pengguna (CRUD & Ubah Role) | Pimpinan Sistem |
| 13 | Analitik Kehadiran | Administrator Sistem, Pimpinan Sistem |

---

## 3. Peran Pengguna

| Peran | Kode Role | Deskripsi |
|---|---|---|
| **Peserta Magang** | `peserta_magang` | Pengguna reguler yang melakukan absensi harian |
| **Administrator Sistem** | `administrator_sistem` | Pengelola data, melakukan verifikasi dan rekap absensi |
| **Pimpinan Sistem** | `pimpinan_sistem` | Level tertinggi, approval izin final & kelola pengguna, tidak wajib absensi |

---

## 4. Prasyarat Pengujian

Sebelum memulai pengujian, pastikan kondisi berikut terpenuhi:

- [ ] Akun penguji untuk setiap peran telah dibuat dan siap digunakan
- [ ] Perangkat penguji memiliki GPS / lokasi aktif
- [ ] Browser yang digunakan: Chrome / Firefox / Safari versi terbaru
- [ ] Koneksi internet stabil
- [ ] Kamera perangkat berfungsi dengan baik (untuk fitur absensi)
- [ ] Perangkat penguji **berada di dalam radius 50 meter** dari kantor untuk skenario absensi sukses, atau **di luar radius** untuk skenario gagal
- [ ] Data seed telah tersedia di database (minimal 1 akun per peran)

---

## 5. Konvensi Status

| Status | Keterangan |
|---|---|
| ✅ **Pass** | Hasil sesuai dengan hasil yang diharapkan |
| ❌ **Fail** | Hasil tidak sesuai, perlu perbaikan |
| ⏭️ **Skip** | Dilewati (belum bisa diuji) |
| 🔄 **In Progress** | Sedang dalam pengujian |

---

## 6. Skenario Pengujian

---

### UAT-01: Autentikasi

**Aktor:** Semua Peran  
**Prasyarat:** Halaman login terbuka di browser

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-01-01 | Register akun baru berhasil | 1. Buka halaman `/register` <br>2. Isi semua field wajib (nama lengkap, username, password) <br>3. Klik tombol "Daftar" | Akun dibuat, pengguna diarahkan ke halaman login atau langsung ke dashboard | | |
| TC-01-02 | Register dengan username yang sudah terdaftar | 1. Buka halaman `/register` <br>2. Isi username yang sudah ada <br>3. Klik "Daftar" | Muncul pesan error bahwa username sudah digunakan | | |
| TC-01-03 | Register dengan field wajib kosong | 1. Buka halaman `/register` <br>2. Tinggalkan field wajib kosong <br>3. Klik "Daftar" | Muncul pesan validasi pada field yang kosong | | |
| TC-01-04 | Login berhasil sebagai Peserta Magang | 1. Buka halaman `/login` <br>2. Masukkan username dan password yang valid <br>3. Klik "Masuk" | Pengguna masuk ke dashboard | | |
| TC-01-05 | Login berhasil sebagai Administrator Sistem | 1. Login dengan akun administrator | Pengguna masuk ke dashboard dengan menu admin tersedia di sidebar | | |
| TC-01-06 | Login berhasil sebagai Pimpinan Sistem | 1. Login dengan akun pimpinan | Pengguna masuk ke dashboard dengan menu pimpinan tersedia | | |
| TC-01-07 | Login dengan password salah | 1. Buka halaman `/login` <br>2. Masukkan username benar, password salah <br>3. Klik "Masuk" | Muncul pesan error "Username atau password salah" | | |
| TC-01-08 | Login dengan username tidak terdaftar | 1. Buka halaman `/login` <br>2. Masukkan username yang tidak terdaftar | Muncul pesan error | | |
| TC-01-09 | Logout dari sistem | 1. Dalam kondisi sudah login <br>2. Klik menu atau tombol "Keluar/Logout" | Sesi berakhir, pengguna diarahkan ke halaman login | | |
| TC-01-10 | Akses halaman dashboard tanpa login | 1. Buka URL `/dashboard` tanpa login | Sistem redirect ke halaman `/login` | | |

---

### UAT-02: Dashboard

**Aktor:** Semua Peran  
**Prasyarat:** Pengguna sudah login

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-02-01 | Tampilkan status absensi hari ini (belum check-in) | 1. Login sebagai peserta magang <br>2. Buka halaman `/dashboard` | Status "Belum Absensi" tampil, tombol "Lakukan Absensi Masuk" tersedia | | |
| TC-02-02 | Tampilkan status absensi hari ini (sudah check-in) | 1. Login setelah melakukan check-in | Status "Sudah Check-in" tampil beserta jam check-in, tombol check-out tersedia | | |
| TC-02-03 | Tampilkan status absensi hari ini (lengkap) | 1. Login setelah check-in dan check-out | Status "Lengkap" tampil, jam check-in dan check-out tertera | | |
| TC-02-04 | Tombol quick link Riwayat Absensi berfungsi | 1. Di dashboard, klik card "Riwayat Absensi" | Diarahkan ke halaman `/riwayat` | | |
| TC-02-05 | Tombol quick link Pengajuan Izin/Sakit berfungsi | 1. Di dashboard, klik card "Pengajuan Izin/Sakit" | Diarahkan ke halaman `/izin/pengajuan` | | |
| TC-02-06 | Pesan motivasi harian tampil | 1. Login dan buka dashboard | Terdapat pesan motivasi / sapaan harian yang relevan | | |
| TC-02-07 | Dashboard Pimpinan tidak menampilkan tombol absensi | 1. Login sebagai pimpinan <br>2. Buka dashboard | Tidak ada tombol check-in/check-out, tersedia informasi ringkasan tim | | |

---

### UAT-03: Absensi (Check-in & Check-out)

**Aktor:** Peserta Magang, Administrator Sistem  
**Prasyarat:** Pengguna sudah login, GPS aktif, kamera tersedia

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-03-01 | Check-in berhasil dari lokasi kantor | 1. Aktifkan GPS, pastikan berada di dalam radius kantor <br>2. Buka `/absensi/check-in` <br>3. Ambil foto selfie <br>4. Klik "Submit Absensi" | Absensi check-in tersimpan, foto dengan watermark (nama, waktu, lokasi, jabatan) tersimpan, status menjadi "Sudah Check-in" | | |
| TC-03-02 | Check-in gagal karena di luar radius | 1. Pastikan GPS aktif di luar radius kantor <br>2. Buka `/absensi/check-in` <br>3. Coba submit | Muncul pesan error lokasi tidak valid, absensi tidak tersimpan | | |
| TC-03-03 | Check-in gagal karena GPS tidak aktif | 1. Matikan GPS/lokasi perangkat <br>2. Buka `/absensi/check-in` | Muncul pesan peringatan untuk mengaktifkan GPS | | |
| TC-03-04 | Check-in tanpa foto | 1. Buka `/absensi/check-in` <br>2. Tidak mengambil foto <br>3. Coba submit | Muncul validasi bahwa foto wajib diambil | | |
| TC-03-05 | Foto selfie mengandung watermark | 1. Lakukan check-in berhasil <br>2. Lihat foto di riwayat absensi | Foto menampilkan watermark: nama lengkap, waktu, koordinat/nama lokasi, jabatan | | |
| TC-03-06 | Check-out berhasil setelah check-in | 1. Setelah check-in, buka `/absensi/check-out` <br>2. Ambil foto selfie <br>3. Klik "Submit Absensi Keluar" | Absensi check-out tersimpan, status hari ini menjadi "Lengkap" | | |
| TC-03-07 | Check-out gagal jika belum check-in | 1. Buka `/absensi` tanpa melakukan check-in | Tombol check-out tidak aktif (disabled) | | |
| TC-03-08 | Tidak bisa check-in dua kali dalam satu hari | 1. Sudah check-in hari ini <br>2. Buka `/absensi/check-in` lagi | Tombol check-in disabled atau muncul notifikasi sudah check-in | | |
| TC-03-09 | Pimpinan tidak bisa melakukan absensi | 1. Login sebagai pimpinan <br>2. Buka halaman `/absensi` | Tampil info bahwa pimpinan tidak perlu melakukan absensi | | |

---

### UAT-04: Riwayat Absensi

**Aktor:** Peserta Magang, Administrator Sistem  
**Prasyarat:** Terdapat data absensi di bulan yang akan dilihat

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-04-01 | Tampilkan riwayat absensi bulan ini | 1. Login <br>2. Buka halaman `/riwayat` | Daftar absensi bulan berjalan tampil dengan status per hari (Hadir, Izin, Sakit, Tanpa Keterangan) | | |
| TC-04-02 | Filter riwayat berdasarkan bulan dan tahun | 1. Di halaman riwayat, pilih bulan dan tahun lain | Data berubah sesuai periode yang dipilih | | |
| TC-04-03 | Tampilkan statistik kehadiran | 1. Buka halaman `/riwayat` | Menampilkan ringkasan: total hadir, izin, sakit, tanpa keterangan | | |
| TC-04-04 | Lihat foto absensi | 1. Di riwayat, klik foto pada salah satu record | Foto selfie dengan watermark tampil dalam preview/dialog | | |
| TC-04-05 | Tampilkan jam check-in dan check-out | 1. Buka riwayat ada data absensi | Kolom jam masuk dan jam keluar tampil dengan benar | | |

---

### UAT-05: Pengajuan Izin / Sakit

**Aktor:** Peserta Magang, Administrator Sistem  
**Prasyarat:** Pengguna sudah login

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-05-01 | Buat pengajuan izin baru berhasil | 1. Buka `/izin/pengajuan` <br>2. Pilih jenis "Izin" <br>3. Isi tanggal, keterangan <br>4. Klik "Ajukan" | Pengajuan tersimpan dengan status "Pending", muncul notifikasi sukses | | |
| TC-05-02 | Buat pengajuan sakit dengan lampiran | 1. Buka `/izin/pengajuan` <br>2. Pilih jenis "Sakit" <br>3. Isi field wajib <br>4. Upload file lampiran (misalnya surat dokter) <br>5. Klik "Ajukan" | Pengajuan sakit tersimpan beserta file lampiran | | |
| TC-05-03 | Submit pengajuan tanpa field wajib | 1. Buka form pengajuan <br>2. Tidak isi field wajib <br>3. Klik ajukan | Muncul pesan validasi pada field yang kosong | | |
| TC-05-04 | Lihat riwayat pengajuan izin | 1. Buka halaman `/izin` | Daftar pengajuan izin beserta status (Pending, Diverifikasi, Disetujui, Ditolak) tampil | | |
| TC-05-05 | Status pengajuan memperlihatkan alur approval | 1. Lihat detail pengajuan | Status menunjukkan tahap: Submit → Admin Verifikasi → Pimpinan Approve | | |

---

### UAT-06: Profil Pengguna

**Aktor:** Semua Peran  
**Prasyarat:** Pengguna sudah login

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-06-01 | Lihat profil lengkap | 1. Buka halaman `/profile` | Informasi profil tampil: nama, universitas, semester, jurusan, divisi, jabatan, kontak | | |
| TC-06-02 | Edit data profil berhasil | 1. Buka halaman profile <br>2. Klik tombol "Edit" <br>3. Ubah salah satu field (misalnya nomor telepon) <br>4. Simpan | Data profil berhasil diperbarui, muncul notifikasi sukses | | |
| TC-06-03 | Upload foto profil | 1. Di halaman profil, klik area foto profil atau tombol ganti foto <br>2. Pilih file gambar <br>3. Simpan | Foto profil berhasil diperbarui dan tampil di navbar/sidebar | | |
| TC-06-04 | Validasi field profil | 1. Di halaman edit profil, kosongkan field wajib | Muncul pesan validasi | | |

---

### UAT-07: Daftar Peserta

**Aktor:** Semua Peran  
**Prasyarat:** Pengguna sudah login, terdapat data peserta

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-07-01 | Tampilkan daftar seluruh peserta | 1. Buka halaman `/peserta` | Daftar peserta magang tampil dengan nama, divisi, dan posisi | | |
| TC-07-02 | Lihat detail profil peserta | 1. Di daftar peserta, klik salah satu peserta | Detail profil peserta tampil (nama, universitas, jurusan, dll.) | | |

---

### UAT-08: Admin – Verifikasi Kehadiran

**Aktor:** Administrator Sistem, Pimpinan Sistem  
**Prasyarat:** Login sebagai admin/pimpinan, terdapat data absensi hari ini

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-08-01 | Tampilkan data absensi harian | 1. Buka `/admin/verifikasi` | Daftar kehadiran seluruh peserta hari ini tampil dengan status masing-masing | | |
| TC-08-02 | Filter absensi berdasarkan tanggal | 1. Di halaman verifikasi, pilih tanggal lain | Data berubah sesuai tanggal yang dipilih | | |
| TC-08-03 | Filter absensi berdasarkan nama / pencarian | 1. Ketik nama di kolom pencarian | Daftar tersaring sesuai kata kunci | | |
| TC-08-04 | Lihat detail foto absensi peserta | 1. Klik tombol detail/foto pada salah satu record | Foto selfie peserta dengan watermark tampil | | |
| TC-08-05 | Sistem otomatis tandai "Tanpa Keterangan" | 1. Pastikan ada peserta yang tidak absen dan tidak mengajukan izin/sakit | Pada akhir hari (atau saat dilihat esok hari), peserta tersebut tercatat sebagai "Tanpa Keterangan" | | |

---

### UAT-09: Admin – Rekap Bulanan

**Aktor:** Administrator Sistem, Pimpinan Sistem  
**Prasyarat:** Login sebagai admin/pimpinan, terdapat data absensi beberapa hari

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-09-01 | Tampilkan rekap bulanan | 1. Buka `/admin/rekap` <br>2. Pilih bulan dan tahun | Tabel rekap absensi seluruh peserta untuk periode tersebut tampil | | |
| TC-09-02 | Filter rekap berdasarkan bulan dan tahun | 1. Ganti bulan/tahun di filter | Data rekap berubah sesuai periode | | |
| TC-09-03 | Export rekap ke Excel berhasil | 1. Di halaman rekap, klik tombol "Export Excel" | File `.xlsx` berhasil diunduh, berisi data rekap absensi lengkap | | |
| TC-09-04 | Format file Excel valid | 1. Buka file Excel hasil export | File terbuka tanpa error, kolom terisi (nama, tanggal, status hadir, izin, sakit, tanpa keterangan) | | |

---

### UAT-10: Admin – Kelola Pengajuan Izin

**Aktor:** Administrator Sistem  
**Prasyarat:** Login sebagai administrator, terdapat pengajuan izin dengan status "Pending"

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-10-01 | Tampilkan daftar pengajuan izin | 1. Buka `/admin/izin` | Daftar pengajuan izin dari seluruh peserta tampil beserta statusnya | | |
| TC-10-02 | Filter pengajuan berdasarkan status | 1. Pilih filter status (Pending, Diverifikasi, Ditolak, dll.) | Daftar tersaring sesuai status | | |
| TC-10-03 | Filter pengajuan berdasarkan nama | 1. Ketik nama peserta di kolom pencarian | Daftar tersaring sesuai kata kunci | | |
| TC-10-04 | Verifikasi pengajuan izin | 1. Pilih pengajuan dengan status "Pending" <br>2. Klik "Verifikasi" <br>3. Konfirmasi aksi | Status berubah menjadi "Diverifikasi", pengajuan diteruskan ke pimpinan untuk approval final | | |
| TC-10-05 | Hold pengajuan izin | 1. Pilih pengajuan <br>2. Klik "Hold" <br>3. Isi alasan hold | Status berubah menjadi "Hold", alasan tersimpan | | |
| TC-10-06 | Tolak pengajuan izin | 1. Pilih pengajuan <br>2. Klik "Tolak" <br>3. Isi alasan penolakan <br>4. Konfirmasi | Status berubah menjadi "Ditolak", alasan penolakan tersimpan | | |
| TC-10-07 | Lihat lampiran pengajuan sakit | 1. Klik tombol detail pada pengajuan sakit <br>2. Lihat lampiran | File lampiran (surat dokter, dll.) dapat dibuka atau diunduh | | |
| TC-10-08 | Alur approval tampil dengan jelas | 1. Lihat halaman kelola izin | Alur approval tertera: Peserta Submit → Admin Verifikasi/Hold → Pimpinan Approve/Reject | | |

---

### UAT-11: Pimpinan – Approval Final Izin

**Aktor:** Pimpinan Sistem  
**Prasyarat:** Login sebagai pimpinan, terdapat pengajuan izin yang sudah "Diverifikasi" oleh admin

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-11-01 | Tampilkan daftar pengajuan yang menunggu approval | 1. Buka `/admin/approval` | Pengajuan izin yang sudah diverifikasi admin tampil menunggu approval pimpinan | | |
| TC-11-02 | Approve pengajuan izin | 1. Pilih pengajuan "Diverifikasi" <br>2. Klik "Approve" <br>3. Konfirmasi | Status berubah menjadi "Disetujui", record absensi peserta diperbarui menjadi izin/sakit | | |
| TC-11-03 | Reject pengajuan izin | 1. Pilih pengajuan <br>2. Klik "Reject" <br>3. Isi alasan <br>4. Konfirmasi | Status berubah menjadi "Ditolak", alasan tersimpan | | |
| TC-11-04 | Pengajuan belum diverifikasi admin tidak muncul | 1. Lihat daftar approval pimpinan | Hanya pengajuan berstatus "Diverifikasi" yang tampil (bukan yang masih "Pending") | | |

---

### UAT-12: Pimpinan – Kelola Pengguna

**Aktor:** Pimpinan Sistem  
**Prasyarat:** Login sebagai pimpinan

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-12-01 | Tampilkan daftar semua pengguna | 1. Buka `/admin/users` | Daftar semua pengguna tampil dengan nama, role, divisi | | |
| TC-12-02 | Lihat detail pengguna | 1. Klik salah satu pengguna | Informasi lengkap pengguna tampil | | |
| TC-12-03 | Ubah role pengguna | 1. Pilih pengguna <br>2. Klik "Ubah Role" <br>3. Pilih role baru <br>4. Simpan | Role pengguna berhasil diperbarui, tampil role baru | | |
| TC-12-04 | Nonaktifkan/hapus akun pengguna | 1. Pilih pengguna <br>2. Klik opsi hapus atau nonaktifkan <br>3. Konfirmasi | Pengguna tidak dapat login, data dihapus atau dinonaktifkan | | |
| TC-12-05 | Filter pengguna berdasarkan role | 1. Gunakan filter role di halaman users | Daftar tersaring berdasarkan role yang dipilih | | |

---

### UAT-13: Pimpinan – Analitik Kehadiran

**Aktor:** Administrator Sistem, Pimpinan Sistem  
**Prasyarat:** Login sebagai pimpinan/admin, terdapat data kehadiran

| ID Test | Deskripsi Skenario | Langkah Pengujian | Hasil yang Diharapkan | Status | Catatan |
|---|---|---|---|---|---|
| TC-13-01 | Tampilkan halaman analitik | 1. Buka `/admin/analytics` | Halaman analitik tampil dengan grafik dan statistik | | |
| TC-13-02 | Ringkasan statistik tampil | 1. Buka halaman analitik | Kartu statistik tampil: Total Peserta, Total Kehadiran, Total Izin, Total Sakit | | |
| TC-13-03 | Grafik tren kehadiran harian tampil | 1. Lihat halaman analitik | Grafik garis/batang tren kehadiran per hari dalam bulan tertera | | |
| TC-13-04 | Grafik distribusi status absensi tampil | 1. Lihat halaman analitik | Grafik pie/donut distribusi (Hadir, Izin, Sakit, Tanpa Keterangan) tampil | | |
| TC-13-05 | Grafik kehadiran per divisi tampil | 1. Lihat halaman analitik | Grafik batang atau tabel kehadiran per divisi tampil | | |
| TC-13-06 | Filter analitik berdasarkan bulan | 1. Pilih bulan berbeda di dropdown | Seluruh grafik dan statistik diperbarui sesuai bulan yang dipilih | | |
| TC-13-07 | Filter analitik berdasarkan tahun | 1. Pilih tahun berbeda di dropdown | Seluruh grafik dan statistik diperbarui sesuai tahun | | |

---

## 7. Ringkasan Hasil Pengujian

| Modul | Total TC | Pass | Fail | Skip | % Pass |
|---|---|---|---|---|---|
| UAT-01: Autentikasi | 10 | | | | |
| UAT-02: Dashboard | 7 | | | | |
| UAT-03: Absensi | 9 | | | | |
| UAT-04: Riwayat Absensi | 5 | | | | |
| UAT-05: Pengajuan Izin/Sakit | 5 | | | | |
| UAT-06: Profil Pengguna | 4 | | | | |
| UAT-07: Daftar Peserta | 2 | | | | |
| UAT-08: Verifikasi Kehadiran | 5 | | | | |
| UAT-09: Rekap Bulanan | 4 | | | | |
| UAT-10: Kelola Pengajuan Izin | 8 | | | | |
| UAT-11: Approval Final Izin | 4 | | | | |
| UAT-12: Kelola Pengguna | 5 | | | | |
| UAT-13: Analitik Kehadiran | 7 | | | | |
| **TOTAL** | **75** | | | | |

---

### Kriteria Kelulusan UAT

Sistem dinyatakan **LULUS** UAT apabila memenuhi kriteria berikut:

- ✅ Minimal **90%** dari seluruh test case bernilai **Pass**
- ✅ **0 bug kritikal** yang belum terselesaikan (fitur utama tidak berjalan sama sekali)
- ✅ Bug minor yang belum terselesaikan telah didokumentasikan dan dijadwalkan perbaikannya

---

### Daftar Defect / Bug

| No | ID Test | Deskripsi Bug | Severity | Status | Assignee |
|---|---|---|---|---|---|
| | | | | | |

> **Severity Level:** Critical / High / Medium / Low

---

## 8. Tanda Tangan Persetujuan

Dengan menandatangani dokumen ini, pihak-pihak terkait menyatakan bahwa UAT telah selesai dilaksanakan dan hasilnya telah disetujui / ditolak.

| Peran | Nama | Tanda Tangan | Tanggal |
|---|---|---|---|
| Penguji (Peserta Magang) | | | |
| Penguji (Administrator Sistem) | | | |
| Penguji (Pimpinan Sistem) | | | |
| Product Owner / Penanggung Jawab | | | |
| Pengembang Sistem | | | |

---

> **Catatan:** Dokumen ini bersifat hidup dan dapat diperbarui sesuai perkembangan sistem.  
> Versi terbaru selalu mengacu pada revisi terkini di repositori proyek.
