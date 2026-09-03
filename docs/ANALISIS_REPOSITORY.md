# Analisis Repository Sistem Absensi Rumah BUMN Makassar

Dokumen ini merangkum hasil analisis repository `absensi-rumah-bumn` berdasarkan pemeriksaan file konfigurasi, source code frontend, route handler API, utilitas, hooks, komponen, schema Supabase, migration SQL, dan dokumen UAT. Analisis tidak mencantumkan nilai rahasia seperti password, token, API key, service role key, atau isi `.env`.

## 1. Ringkasan Stack Teknologi

| No | Kategori | Teknologi/Library | Bukti Repository | Fungsi |
|---:|---|---|---|---|
| 1 | Framework | Next.js 16 App Router | `package.json`, `src/app` | Framework aplikasi web React dengan routing berbasis folder dan route handler API. |
| 2 | Bahasa | TypeScript, TSX | `tsconfig.json`, `src/**/*.ts`, `src/**/*.tsx` | Bahasa utama untuk frontend, route handler, hooks, utilitas, dan tipe data. |
| 3 | UI | Tailwind CSS v4, shadcn/ui, Radix UI | `components.json`, `src/components/ui` | Styling, komponen UI, dialog, dropdown, select, toast, card, table, dan badge. |
| 4 | Ikon | `lucide-react` | `package.json`, komponen layout/halaman | Ikon navigasi dan aksi. |
| 5 | Backend/Auth/DB | Supabase, PostgreSQL, Supabase Auth, Supabase Storage, RLS | `src/lib/supabase`, `supabase/*.sql` | Autentikasi, penyimpanan data, policy akses, dan penyimpanan foto/lampiran. |
| 6 | Form/Validasi | React state manual, `react-hook-form`, `zod` | `package.json`, halaman form | Dependency tersedia; implementasi form yang ditemukan banyak memakai state manual dan validasi eksplisit. |
| 7 | Geolocation | Browser Geolocation API, Haversine formula | `src/utils/gps-validator.ts`, `src/hooks/useGeolocation.ts` | Pengambilan koordinat, validasi akurasi, validasi radius, dan perhitungan jarak. |
| 8 | Kamera/Watermark | MediaDevices API, HTML Canvas | `src/components/attendance/CameraCapture.tsx` | Akses kamera, capture foto, penambahan watermark client-side. |
| 9 | Reverse Geocoding | Nominatim/OpenStreetMap via route internal | `src/app/api/location/reverse/route.ts` | Mengubah koordinat menjadi nama lokasi ringkas untuk watermark. |
| 10 | Ekspor | ExcelJS, FileSaver, CSV manual | `src/app/(dashboard)/admin/rekap/page.tsx` | Ekspor rekap absensi ke Excel dengan foto dan CSV. |
| 11 | Grafik | Recharts | `src/app/(dashboard)/admin/analytics/page.tsx`, `src/components/analytics/AnalyticsCharts.tsx` | Visualisasi tren kehadiran, distribusi status, dan statistik divisi. |
| 12 | Deployment | Vercel Cron, Next production build | `vercel.json`, `README.md` | Deployment web dan job terjadwal auto absent/cleanup. |

Catatan validasi: README menyebut `Sharp` untuk watermark server-side, tetapi tidak ditemukan dependency `sharp` pada `package.json` dan tidak ditemukan import/pemakaian `sharp` pada `src`. Implementasi watermark yang benar-benar ditemukan berada pada client-side canvas di `CameraCapture.tsx`.

## 2. Struktur Proyek

| No | Path/Folder | Fungsi |
|---:|---|---|
| 1 | `src/app` | Routing Next.js App Router, halaman auth/dashboard, dan route handler API. |
| 2 | `src/app/(auth)` | Halaman login dan register. |
| 3 | `src/app/(dashboard)` | Halaman terproteksi: dashboard, absensi, riwayat, izin, profil, peserta, dan admin panel. |
| 4 | `src/app/api` | API route untuk attendance, auth, profile, leave, holidays, notifications, cron, upload, reverse geocode, dan debug. |
| 5 | `src/components/attendance` | Komponen proses absensi: validasi lokasi, capture kamera, watermark, dan submit check-in/check-out. |
| 6 | `src/components/layout` | Dashboard layout, sidebar, navbar, dan footer. |
| 7 | `src/components/shared` | ProtectedRoute, loading, dialog konfirmasi, popup sukses, dan approval popup. |
| 8 | `src/components/ui` | Komponen shadcn/Radix seperti button, card, table, badge, input, select, tabs, dialog, toast. |
| 9 | `src/components/profile` | Upload dan crop foto profil. |
| 10 | `src/components/peserta` | Daftar anggota/peserta dengan filter dan modal detail. |
| 11 | `src/components/notifications` | Notification center dan banner notifikasi. |
| 12 | `src/components/analytics` | Komponen chart berbasis Recharts. |
| 13 | `src/contexts` | `AuthContext` sebagai pusat state user, profile, cache profile, dan sign out. |
| 14 | `src/hooks` | Custom hooks untuk auth, attendance, geolocation, notifications, dan toast. |
| 15 | `src/lib/supabase` | Supabase browser client, server client, dan middleware session. |
| 16 | `src/lib/constants.ts` | Konfigurasi mode testing dan lokasi kantor berbasis environment variable. |
| 17 | `src/utils` | Utilitas GPS, formatter tanggal, aturan absensi, izin sementara, reverse geocode, dan transformasi teks. |
| 18 | `src/types` | Tipe TypeScript untuk database, role, attendance, leave request, notifikasi, dan GPS. |
| 19 | `supabase` | Schema awal dan migration SQL database/RLS/storage. |
| 20 | `public` | Asset publik seperti logo Rumah BUMN, background login, icon bawaan Next. |
| 21 | `assets` | Asset laporan/proyek, termasuk logo Unhas. |
| 22 | `scripts` | Script seed dan generator laporan lama. Ditemukan script seed dengan kredensial hardcoded sehingga perlu ditangani sebagai risiko keamanan. |
| 23 | `docs` | Folder output dokumentasi yang dibuat dari hasil analisis ini. |

## 3. Database dan Storage

Database menggunakan Supabase/PostgreSQL. Schema awal berada pada `supabase/schema.sql`, lalu dikembangkan melalui beberapa migration. Entitas final yang ditemukan adalah sebagai berikut.

| No | Entitas/Tabel | Field Penting | Fungsi |
|---:|---|---|---|
| 1 | `auth.users` | Dikelola Supabase Auth | Menyimpan akun autentikasi. Aplikasi login dengan username yang dipetakan ke email internal. |
| 2 | `profiles` | `id`, `username`, `full_name`, `university`, `semester`, `major`, `birth_place`, `birth_date`, `gender`, `phone`, `address`, `division`, `position`, `role`, `avatar_url`, `instagram_username`, `password_changed_at`, `created_at`, `updated_at` | Profil aplikasi yang melengkapi data Supabase Auth dan menentukan role pengguna. |
| 3 | `attendances` | `id`, `user_id`, `date`, `check_in_time`, `check_out_time`, `check_in_photo`, `check_out_photo`, koordinat check-in/out, `status`, `is_late`, `late_minutes`, `auto_marked`, `marked_at` | Pencatatan absensi harian, foto, koordinat, keterlambatan, dan status hadir/izin/sakit/tanpa keterangan. |
| 4 | `leave_requests` | `id`, `user_id`, `type`, `request_mode`, `start_date`, `end_date`, `start_time`, `end_time`, `duration_minutes`, `affects_attendance`, `proof_latitude`, `proof_longitude`, `proof_accuracy`, `proof_captured_at`, `reason`, `attachment_url`, `status`, field hold/verified/approved/rejected, `edit_history` | Pengajuan izin/sakit, termasuk izin sementara, bukti foto/lokasi, hold, verifikasi admin, approval pimpinan, dan riwayat edit. |
| 5 | `notifications` | `id`, `user_id`, `type`, `title`, `message`, `reference_id`, `is_read`, `created_at` | Notifikasi realtime untuk pengajuan izin, verifikasi, hold, approval, dan penolakan. |
| 6 | `holidays` | `id`, `date`, `note`, `active`, `created_by`, `created_at` | Kalender hari libur yang menutup absensi pada tanggal aktif. |
| 7 | `deletion_logs` | `id`, `deleted_at`, `records_deleted`, `status`, `error_message` | Audit trail cleanup mingguan. |
| 8 | Storage `attendance-photos` | path file per user | Menyimpan foto check-in/check-out yang sudah diberi watermark. |
| 9 | Storage `leave-attachments` | path file per user | Menyimpan lampiran izin/sakit dan bukti izin. |
| 10 | Storage `profile-avatars` | path avatar per user | Menyimpan foto profil pengguna. |

Relasi utama:

- `profiles.id` mereferensikan `auth.users.id`.
- `attendances.user_id` mereferensikan `profiles.id` dengan constraint unik `user_id + date`.
- `leave_requests.user_id` mereferensikan `profiles.id`; field `hold_by`, `verified_by`, `approved_by`, `rejected_by`, `reviewed_by` juga mereferensikan `profiles.id`.
- `notifications.user_id` mereferensikan `profiles.id`, sedangkan `reference_id` mengarah ke konteks pengajuan izin.
- `holidays.created_by` mereferensikan `profiles.id`.

Rekomendasi gambar ERD: tampilkan `auth.users -> profiles -> attendances`, `profiles -> leave_requests`, relasi reviewer pada leave request, `profiles -> notifications`, serta storage bucket sebagai entitas eksternal.

## 4. Role dan Hak Akses

| Role | Hak Akses | Halaman/Fitur yang Bisa Diakses |
|---|---|---|
| `peserta_magang` | Login/register, melihat dashboard pribadi, daftar anggota, absensi masuk/keluar, riwayat absensi, pengajuan izin/sakit, edit profil, avatar, username/password. | `/dashboard`, `/peserta`, `/absensi`, `/absensi/check-in`, `/absensi/check-out`, `/riwayat`, `/izin`, `/izin/pengajuan`, `/profile`. |
| `administrator_sistem` | Hak peserta tertentu ditambah panel admin untuk verifikasi tampilan absensi, rekap/export, hari libur, verifikasi/hold izin, analytics. Berdasarkan sidebar, administrator juga dapat melakukan absensi dan melihat riwayat sendiri. | Halaman peserta plus `/admin/verifikasi`, `/admin/rekap`, `/admin/holidays`, `/admin/izin`, `/admin/analytics`. |
| `pimpinan_sistem` | Monitoring dashboard, daftar peserta, profil, verifikasi tampilan absensi, rekap/export, hari libur, approval final izin, kelola pengguna, analytics. Pimpinan dikecualikan dari kewajiban absensi. | `/dashboard`, `/peserta`, `/profile`, `/admin/verifikasi`, `/admin/rekap`, `/admin/holidays`, `/admin/approval`, `/admin/users`, `/admin/analytics`. |

Proteksi akses dilakukan melalui kombinasi Supabase Auth, middleware session, `ProtectedRoute`, filtering menu sidebar berbasis role, route handler checks, dan RLS pada Supabase.

## 5. Fitur Utama yang Tervalidasi dari Kode

| No | Fitur | Status di Kode | Catatan |
|---:|---|---|---|
| 1 | Login/register username | Ada | Username dipetakan ke email internal melalui helper auth email. |
| 2 | Session dan redirect auth | Ada | Middleware redirect protected route ke `/login`; root diarahkan ke dashboard/login. |
| 3 | Role-based access control | Ada | Role `peserta_magang`, `administrator_sistem`, `pimpinan_sistem`. |
| 4 | Check-in/check-out GPS | Ada | Browser Geolocation API, Haversine, validasi server dan client. |
| 5 | Batas radius lokasi | Ada | Radius dikonfigurasi via environment variable; fallback kode dan README berbeda sehingga perlu konfirmasi konfigurasi produksi. |
| 6 | Validasi waktu absensi | Ada | Absensi dibuka 06.00-21.00 WITA, akhir pekan/hari libur diblokir. |
| 7 | Deteksi terlambat | Ada | Check-in setelah batas 08.00 WITA diberi `is_late` dan `late_minutes`. |
| 8 | Kamera/selfie | Ada | Menggunakan `navigator.mediaDevices.getUserMedia`. |
| 9 | Watermark foto | Ada | Canvas client-side: label absensi, tanggal, waktu WITA, nama lokasi, nama, posisi, dan Rumah BUMN Makassar. |
| 10 | Reverse geocode | Ada | Route `/api/location/reverse` memakai Nominatim/OpenStreetMap. |
| 11 | Riwayat absensi | Ada | Filter bulan/tahun, statistik status, preview/download foto. |
| 12 | Pengajuan izin/sakit | Ada | Izin harian, izin sementara, sakit, lampiran, status bertingkat. |
| 13 | Bukti izin dengan GPS | Ada | Izin mewajibkan foto bukti dan metadata lokasi, tanpa radius kantor. |
| 14 | Verifikasi admin untuk izin | Ada | Admin dapat `verify` atau `hold`. |
| 15 | Approval pimpinan | Ada | Pimpinan dapat `approve` atau `reject` pengajuan yang sudah verified. |
| 16 | Rekap dan export | Ada | CSV dan Excel dengan foto. Export PDF belum ditemukan. |
| 17 | Dashboard monitoring pimpinan | Ada | Statistik realtime hari ini untuk semua non-pimpinan. |
| 18 | Analytics | Ada | Ringkasan dan grafik Recharts. |
| 19 | Hari libur | Ada | Tabel `holidays`, halaman admin, dan validasi pada dashboard/absensi/API. |
| 20 | Auto absent cron | Ada | Endpoint cron menandai `tanpa_keterangan`, dilindungi `CRON_SECRET`. |
| 21 | Weekly cleanup | Ada | Endpoint cleanup menghapus attendance/leave dan file terkait, dilindungi `CRON_SECRET`. |
| 22 | Audit log cleanup | Ada | Tabel `deletion_logs`. |
| 23 | Test otomatis | Belum ditemukan pada repository | Tidak ditemukan Jest/Vitest/Playwright/Cypress/spec/test file. |
| 24 | Export PDF | Belum ditemukan pada repository | Dependency dan implementasi PDF tidak ditemukan. |
| 25 | Face recognition | Belum ditemukan pada repository | Tidak ada model/logic pengenalan wajah. |

## 6. Halaman Frontend

| No | Route | Fungsi | Role |
|---:|---|---|---|
| 1 | `/` | Redirect ke `/dashboard` jika login atau `/login` jika belum login. | Semua |
| 2 | `/login` | Login username/password. | Publik |
| 3 | `/register` | Registrasi peserta dengan data profil lengkap. | Publik |
| 4 | `/dashboard` | Dashboard peserta/admin atau monitoring pimpinan. | Semua login |
| 5 | `/peserta` | Daftar anggota dengan search/filter dan modal detail. | Semua login |
| 6 | `/absensi` | Pilihan check-in/check-out dan status absensi hari ini. | Peserta, administrator |
| 7 | `/absensi/check-in` | Proses lokasi, kamera, watermark, dan submit check-in. | Peserta, administrator |
| 8 | `/absensi/check-out` | Proses lokasi, kamera, watermark, dan submit check-out. | Peserta, administrator |
| 9 | `/riwayat` | Riwayat absensi bulanan, statistik, preview/download foto. | Peserta, administrator |
| 10 | `/izin` | Riwayat pengajuan izin/sakit dan edit ulang jika hold. | Peserta, administrator |
| 11 | `/izin/pengajuan` | Form pengajuan izin/sakit, izin sementara, foto bukti izin + GPS. | Peserta, administrator |
| 12 | `/profile` | Profil, edit data, upload avatar, ubah username/password. | Semua login |
| 13 | `/admin/verifikasi` | Verifikasi/pemeriksaan data absensi harian dan foto. | Administrator, pimpinan |
| 14 | `/admin/rekap` | Rekap absensi, filter, preview foto, export CSV/Excel. | Administrator, pimpinan |
| 15 | `/admin/holidays` | Pengaturan hari libur. | Administrator, pimpinan |
| 16 | `/admin/izin` | Verifikasi/hold pengajuan izin oleh admin. | Administrator |
| 17 | `/admin/approval` | Approval/reject final izin oleh pimpinan. | Pimpinan |
| 18 | `/admin/users` | Kelola pengguna, role, divisi, jabatan, hapus user. | Pimpinan |
| 19 | `/admin/analytics` | Analitik kehadiran bulanan. | Administrator, pimpinan |

## 7. API/Service Layer

| No | Endpoint/Fungsi | Method | Input | Output | Kegunaan |
|---:|---|---|---|---|---|
| 1 | `/api/attendance/check-in` | POST | `photo`, `latitude`, `longitude` | `success`, `photoUrl`, status keterlambatan | Mencatat check-in, validasi role/lokasi/hari/waktu/izin, upload foto. |
| 2 | `/api/attendance/check-out` | POST | `photo`, `latitude`, `longitude` | `success`, `photoUrl` | Mencatat check-out setelah check-in. |
| 3 | `/api/upload` | POST | `photo` | `photoUrl` | Upload foto legacy ke `attendance-photos`. |
| 4 | `/api/auth/check-username` | POST | `username` | `available`, `code`, `reason` | Validasi format dan ketersediaan username. |
| 5 | `/api/auth/resolve-email` | POST | `username` | `email` atau `null` | Lookup email Auth aktual saat username berubah. |
| 6 | `/api/auth/callback` | GET | `code` | redirect `/dashboard` | Callback Supabase Auth. |
| 7 | `/api/auth/delete-user` | DELETE | `userId` | `success`, `message` | Hapus user oleh pimpinan, termasuk profile/auth/storage terkait. |
| 8 | `/api/profile/avatar` | POST | `avatar` atau `remove=true` | `avatarUrl` | Upload/hapus avatar profil. |
| 9 | `/api/profile/change-password` | PATCH | `currentPassword`, `newPassword` | `success`, `message` | Mengubah password setelah verifikasi password lama. |
| 10 | `/api/profile/change-username` | POST/PATCH | `username` atau `newUsername` | ketersediaan atau update username | Cek dan ubah username serta email Auth. |
| 11 | `/api/leave` | GET | query `status`, `all` | daftar leave request | Ambil pengajuan milik user atau seluruh pengajuan untuk admin/pimpinan. |
| 12 | `/api/leave` | POST | form izin/sakit, tanggal/jam, alasan, attachment, metadata GPS | `success`, mode/durasi/dampak | Membuat pengajuan izin/sakit. |
| 13 | `/api/leave` | PATCH | `id`, `action`, catatan | `success` | Admin verify/hold, pimpinan approve/reject. |
| 14 | `/api/leave/[id]/edit` | PATCH | update form pengajuan hold | `success` | Peserta mengedit pengajuan yang di-hold dan mengirim ulang. |
| 15 | `/api/holidays` | GET | `date` atau `start` + `end` | holiday/holidays | Membaca data hari libur. |
| 16 | `/api/holidays` | POST | `date`, `note`, `active` | holiday | Upsert hari libur oleh admin/pimpinan. |
| 17 | `/api/holidays` | DELETE | `date` | `success` | Hapus hari libur. |
| 18 | `/api/notifications` | GET/PATCH | query unread/limit, ids/markAll | notifications/success | Ambil dan tandai notifikasi. |
| 19 | `/api/location/reverse` | GET | `lat`, `lon` | `locationName` | Reverse geocode untuk watermark. |
| 20 | `/api/cron/auto-absent` | POST | Bearer `CRON_SECRET` | stats | Menandai tanpa keterangan pada hari kerja. |
| 21 | `/api/cron/weekly-cleanup` | POST/GET | Bearer `CRON_SECRET`, optional `dry_run` | status/stats | Cleanup data attendance/leave dan health check endpoint. |
| 22 | `/api/debug/check-auth` | GET | session + query | data debug | Debug autentikasi; perlu dibatasi pada produksi. |
| 23 | `/api/debug/create-users` | POST | tidak terlihat input khusus | user debug | Membuat akun debug; perlu dibatasi pada produksi. |

## 8. Mekanisme Absensi Berbasis Lokasi

Sistem menggunakan Browser Geolocation API melalui `navigator.geolocation.getCurrentPosition`. Utilitas `gps-validator.ts` melakukan beberapa percobaan pengambilan lokasi dengan opsi high accuracy, timeout berbeda, fallback iOS Safari, serta validasi akurasi dan umur data lokasi. Fungsi `calculateDistance` menggunakan rumus Haversine untuk menghitung jarak user terhadap koordinat kantor. Validasi radius dilakukan di sisi client melalui `useGeolocation` dan di sisi server pada endpoint check-in/check-out.

Absensi juga dibatasi oleh aturan hari dan waktu: akhir pekan ditolak, tanggal pada tabel `holidays` yang aktif ditolak, absensi dibuka mulai 06.00 WITA dan ditutup 21.00 WITA, serta keterlambatan dihitung setelah 08.00 WITA. Jika `NEXT_PUBLIC_TESTING_MODE=true`, validasi lokasi dilonggarkan; mode ini harus nonaktif pada produksi.

## 9. Deployment dan Konfigurasi

Cara menjalankan lokal berdasarkan README dan `package.json`:

```bash
npm install
npm run dev
```

Build production:

```bash
npm run build
npm run start
```

Environment variable yang dibutuhkan tanpa nilai:

| Variabel | Fungsi |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key Supabase untuk client dan server SSR sesuai RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role untuk operasi admin server-side. Jangan diekspos ke client. |
| `NEXT_PUBLIC_OFFICE_LATITUDE` | Latitude kantor. |
| `NEXT_PUBLIC_OFFICE_LONGITUDE` | Longitude kantor. |
| `NEXT_PUBLIC_OFFICE_RADIUS` | Radius valid absensi dalam meter. |
| `NEXT_PUBLIC_TESTING_MODE` | Mode pengujian yang membypass validasi radius. |
| `NEXT_PUBLIC_AUTH_EMAIL_DOMAIN` | Domain email internal untuk pemetaan username. |
| `NEXT_PUBLIC_LEGACY_AUTH_EMAIL_DOMAIN` | Domain fallback untuk login akun lama. |
| `CRON_SECRET` | Token Bearer endpoint cron. |

Deployment production diarahkan ke Vercel berdasarkan README dan `vercel.json`. Vercel Cron menjalankan `/api/cron/auto-absent` pada hari kerja dan `/api/cron/weekly-cleanup` setiap Minggu sesuai jadwal UTC di `vercel.json`.

## 10. Pengujian

Tidak ditemukan test otomatis pada repository. Dokumen `UAT-Sistem-Absensi-Rumah-BUMN.md` dan `.csv` tersedia dengan status draft dan 75 skenario UAT. Laporan utama menyertakan tabel black-box testing minimal 12 skenario dengan status “Belum dijalankan/perlu UAT”.

## 11. Catatan Kekurangan dan Risiko

| No | Temuan | Risiko | Rekomendasi |
|---:|---|---|---|
| 1 | `scripts/seed.mjs` memuat kredensial Supabase service role secara hardcoded. | Kebocoran akses administratif database. | Rotasi key, hapus nilai rahasia dari repo, gunakan environment variable. |
| 2 | Endpoint cleanup dan delete-user membaca kolom `check_in_photo_url`/`check_out_photo_url`, sedangkan schema/kode memakai `check_in_photo`/`check_out_photo`. | File foto lama mungkin tidak terhapus dari Storage. | Selaraskan nama kolom dan uji cleanup/delete-user. |
| 3 | README dan fallback kode memiliki konfigurasi lokasi/radius yang tidak konsisten. | Absensi produksi dapat memakai lokasi/radius salah jika env tidak diset. | Pastikan environment production berisi koordinat dan radius final yang dikonfirmasi instansi. |
| 4 | `NEXT_PUBLIC_TESTING_MODE` dapat membypass radius. | Absensi di luar lokasi bisa diterima jika aktif di produksi. | Pastikan bernilai false pada production dan audit env deployment. |
| 5 | Endpoint debug tersedia di `src/app/api/debug`. | Penyalahgunaan apabila terbuka di produksi. | Batasi berdasarkan environment/role atau hapus sebelum produksi. |
| 6 | Foto absensi berada pada bucket public. | Potensi paparan foto jika URL tersebar. | Evaluasi signed URL/private bucket dan kebijakan retensi. |
| 7 | `profiles_select_all` mengizinkan semua user membaca seluruh profil. | Data pribadi seperti telepon/alamat dapat terlihat luas. | Batasi field publik atau buat view khusus direktori peserta. |
| 8 | Weekly cleanup menghapus semua attendance dan leave request. | Risiko kehilangan data historis apabila tidak sesuai kebijakan administrasi. | Tinjau kebijakan retensi, backup, dan jalankan `dry_run` sebelum aktif. |
| 9 | Tidak ada test otomatis. | Regresi sulit dideteksi. | Tambahkan unit test utilitas, integration test API, dan E2E untuk flow utama. |
| 10 | Export PDF belum ditemukan. | Jika dibutuhkan laporan formal PDF, fitur belum tersedia. | Tambahkan generator PDF atau dokumentasikan bahwa ekspor saat ini CSV/Excel. |
| 11 | Validasi anti-spoofing GPS terbatas pada akurasi, umur data, HTTPS, dan server radius. | Fake GPS masih mungkin dilakukan pada perangkat tertentu. | Tambahkan audit log, anomali lokasi, device fingerprint ringan, dan kebijakan verifikasi manual. |

