# Sistem Absensi Digital - Rumah BUMN Makassar

Sistem absensi digital berbasis web untuk peserta magang Rumah BUMN Makassar dengan fitur GPS verification, foto selfie dengan watermark, dan manajemen izin/sakit.

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Database & Auth:** Supabase (PostgreSQL + Auth + Storage)
- **Styling:** Tailwind CSS v4 + shadcn/ui components
- **Image Processing:** Sharp (server-side watermark & compression)
- **Charts:** Recharts
- **Icons:** Lucide React
- **Form Validation:** React Hook Form + Zod
- **Excel Export:** xlsx

## Fitur Utama

### Peserta Magang (User)
- Login/Register dengan username
- Absensi check-in & check-out dengan GPS verification
- Foto selfie dengan watermark otomatis (nama, waktu, lokasi, jabatan)
- Riwayat kehadiran bulanan dengan statistik
- Pengajuan izin/sakit dengan lampiran
- Profil lengkap dengan edit

### Admin
- Verifikasi kehadiran harian
- Rekap bulanan dengan export Excel
- Manajemen izin/sakit (approve/reject)

### Pimpinan
- Semua fitur admin
- Kelola pengguna (CRUD, ubah role)
- Dashboard analitik dengan grafik (tren harian, distribusi status, per divisi)

## Prasyarat

- Node.js 18+
- Akun [Supabase](https://supabase.com) (gratis)

## Instalasi

### 1. Clone & Install Dependencies

```bash
git clone <repository-url>
cd absensi-rumah-bumn
npm install
```

### 2. Setup Supabase

1. Buat project baru di [Supabase Dashboard](https://app.supabase.com)
2. Buka **SQL Editor** dan jalankan file `supabase/schema.sql`
3. Salin **Project URL** dan **anon key** dari Settings > API

### 3. Konfigurasi Environment

Edit file `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Koordinat kantor Rumah BUMN Makassar
NEXT_PUBLIC_OFFICE_LATITUDE=-5.135399
NEXT_PUBLIC_OFFICE_LONGITUDE=119.423790
NEXT_PUBLIC_OFFICE_RADIUS=50
```

### 4. Setup Storage Buckets

Jika belum dibuat dari SQL schema, buat manual di Supabase Dashboard:
1. Buka **Storage**
2. Buat bucket `attendance-photos` (Public)
3. Buat bucket `leave-attachments` (Public)

### 5. Jalankan Development Server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

### 6. Buat Akun Admin

1. Register melalui aplikasi
2. Buka Supabase Dashboard > SQL Editor
3. Jalankan:
```sql
UPDATE public.profiles SET role = 'pimpinan' WHERE username = 'admin';
```

## Deployment ke Vercel

### 1. Push ke GitHub

```bash
git init
git add .
git commit -m "Initial commit: Sistem Absensi Digital"
git remote add origin <github-repo-url>
git push -u origin main
```

### 2. Deploy di Vercel

1. Buka [vercel.com](https://vercel.com) dan import repository
2. Tambahkan Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_OFFICE_LATITUDE`
   - `NEXT_PUBLIC_OFFICE_LONGITUDE`
   - `NEXT_PUBLIC_OFFICE_RADIUS`
3. Deploy

## Struktur Project

```
src/
├── app/
│   ├── (auth)/          # Login & Register pages
│   ├── (dashboard)/     # Protected pages
│   │   ├── admin/       # Admin & Pimpinan pages
│   │   ├── absensi/     # Check-in/Check-out
│   │   ├── dashboard/   # Home dashboard
│   │   ├── izin/        # Leave management
│   │   ├── profile/     # User profile
│   │   └── riwayat/     # Attendance history
│   └── api/             # API routes
├── components/
│   ├── attendance/      # CameraCapture, LocationChecker, AttendanceButton
│   ├── layout/          # Navbar, Sidebar, DashboardLayout
│   ├── shared/          # LoadingSpinner, ProtectedRoute
│   └── ui/              # shadcn/ui components
├── hooks/               # Custom hooks
├── lib/supabase/        # Supabase client helpers
├── types/               # TypeScript interfaces
├── utils/               # GPS validator, date formatter
└── middleware.ts        # Auth middleware
```

## GPS Configuration

Lokasi kantor: Rumah BUMN Makassar
- Latitude: -5.135399
- Longitude: 119.423790
- Radius: 50 meter

Ubah koordinat di `.env.local` jika lokasi kantor berubah.

## Lisensi

MIT License

---

Dibuat untuk program magang Rumah BUMN Makassar © 2025
