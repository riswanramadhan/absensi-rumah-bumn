# Daftar Screenshot yang Diperlukan

Folder tujuan gambar: `docs/assets/`.

Screenshot aktual belum diambil pada sesi ini karena proses capture browser terautentikasi dan data Supabase aktif belum dijalankan. Daftar berikut disiapkan sebagai checklist manual untuk melengkapi laporan.

| No | Nama File Disarankan | Halaman/Objek | Tujuan dalam Laporan | Status |
|---:|---|---|---|---|
| 1 | `gambar-logo-rumah-bumn.png` | Logo Rumah BUMN Makassar | Daftar gambar dan halaman sampul/lokasi kerja praktik | Perlu diambil/dikonfirmasi |
| 2 | `gambar-login.png` | `/login` | Menunjukkan halaman autentikasi pengguna | Perlu diambil |
| 3 | `gambar-register.png` | `/register` | Menunjukkan form pendaftaran peserta | Perlu diambil |
| 4 | `gambar-dashboard-peserta.png` | `/dashboard` sebagai peserta | Menunjukkan status absensi dan statistik peserta | Perlu diambil |
| 5 | `gambar-dashboard-pimpinan.png` | `/dashboard` sebagai pimpinan | Menunjukkan monitoring realtime pimpinan | Perlu diambil |
| 6 | `gambar-absensi.png` | `/absensi` | Menunjukkan pilihan check-in/check-out | Perlu diambil |
| 7 | `gambar-verifikasi-lokasi.png` | `/absensi/check-in` atau `/absensi/check-out` | Menunjukkan validasi lokasi GPS | Perlu diambil |
| 8 | `gambar-kamera-watermark.png` | Komponen kamera absensi | Menunjukkan selfie dan watermark | Perlu diambil |
| 9 | `gambar-riwayat-absensi.png` | `/riwayat` | Menunjukkan riwayat absensi dan foto | Perlu diambil |
| 10 | `gambar-pengajuan-izin.png` | `/izin/pengajuan` | Menunjukkan form izin/sakit dan bukti lokasi | Perlu diambil |
| 11 | `gambar-riwayat-izin.png` | `/izin` | Menunjukkan status pengajuan izin/sakit | Perlu diambil |
| 12 | `gambar-dashboard-admin-verifikasi.png` | `/admin/verifikasi` | Menunjukkan pemeriksaan absensi harian | Perlu diambil |
| 13 | `gambar-kelola-izin-admin.png` | `/admin/izin` | Menunjukkan verifikasi/hold oleh admin | Perlu diambil |
| 14 | `gambar-approval-pimpinan.png` | `/admin/approval` | Menunjukkan approval/reject final oleh pimpinan | Perlu diambil |
| 15 | `gambar-rekap-absensi.png` | `/admin/rekap` | Menunjukkan rekap, filter, dan tombol export | Perlu diambil |
| 16 | `gambar-export-excel.png` | File Excel hasil export | Menunjukkan hasil export Excel dengan foto | Perlu diambil |
| 17 | `gambar-analytics.png` | `/admin/analytics` | Menunjukkan grafik kehadiran | Perlu diambil |
| 18 | `gambar-kelola-pengguna.png` | `/admin/users` | Menunjukkan manajemen role/pengguna | Perlu diambil |
| 19 | `gambar-hari-libur.png` | `/admin/holidays` | Menunjukkan pengaturan hari libur | Perlu diambil |
| 20 | `gambar-profile.png` | `/profile` | Menunjukkan profil, avatar, username/password | Perlu diambil |
| 21 | `diagram-arsitektur-sistem.png` | Diagram arsitektur | Menjelaskan alur browser, Next.js, Supabase, Storage, dan cron | Dapat dibuat dari `docs/assets/diagram-arsitektur-sistem.mmd` |
| 22 | `diagram-erd.png` | ERD database | Menjelaskan relasi `profiles`, `attendances`, `leave_requests`, `notifications`, `holidays` | Dapat dibuat dari `docs/assets/diagram-erd.mmd` |
| 23 | `diagram-alur-absensi.png` | Flow absensi | Menjelaskan login, lokasi, kamera, API, storage, database | Perlu dibuat |
| 24 | `diagram-alur-approval-izin.png` | Flow izin/sakit | Menjelaskan submit, verify/hold, approve/reject | Perlu dibuat |
| 25 | `gambar-deployment-flow.png` | Deployment flow | Menjelaskan GitHub/Vercel/Supabase/env/cron | Perlu dibuat |

## Catatan Pengambilan Screenshot

1. Gunakan data dummy atau akun uji; jangan menampilkan data pribadi nyata.
2. Jangan menampilkan nilai environment variable, token, service role key, atau isi `.env`.
3. Untuk foto absensi, gunakan contoh foto uji dan pastikan wajah/data sensitif boleh digunakan.
4. Bila screenshot menampilkan nomor WhatsApp/alamat, samarkan sebelum dimasukkan ke laporan.
5. Gunakan ukuran browser desktop 1440x900 untuk halaman admin dan mobile 390x844 untuk flow absensi agar dokumentasi responsif lengkap.

