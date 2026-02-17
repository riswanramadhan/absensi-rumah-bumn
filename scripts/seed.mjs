// ============================================
// SEED SCRIPT - Supabase Test Data
// Sistem Absensi Digital - Rumah BUMN Makassar
// Step 1: Create schema via direct PostgreSQL
// Step 2: Create users via Admin API
// Step 3: Insert seed data via Admin API
// ============================================

import { createClient } from '@supabase/supabase-js';
import pg from 'pg';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SUPABASE_URL = 'https://qoyreqxcpjbjqinrniue.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFveXJlcXhjcGpianFpbnJuaXVlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MTIyNzMwOSwiZXhwIjoyMDg2ODAzMzA5fQ.4o5hybBnSx3bNetOFLDJPGPUwacibj4Daz55E6Ql-Yw';
const DB_PASSWORD = 'riswan0110!';
const DB_HOST = 'aws-1-ap-southeast-2.pooler.supabase.com';

// Admin client bypasses RLS
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Office location
const OFFICE_LAT = -4.543078210872002; 
const OFFICE_LNG = 120.29894684193975;

// Test accounts
const ACCOUNTS = [
  {
    username: 'pimpinan',
    password: 'Pimpinan123!',
    profile: {
      full_name: 'Pimpinan Rumah BUMN',
      university: '-',
      semester: '-',
      major: '-',
      birth_place: 'Makassar',
      birth_date: '1985-01-01',
      gender: 'Laki-laki',
      phone: '081200000001',
      address: 'Jl. Perintis Kemerdekaan No. 10, Makassar',
      division: 'Program Development',
      position: 'Leader',
      role: 'superadmin',
    },
  },
  {
    username: 'frontoffice',
    password: 'FrontOffice123!',
    profile: {
      full_name: 'Staff Front Office',
      university: 'Universitas Hasanuddin',
      semester: '8',
      major: 'Administrasi Bisnis',
      birth_place: 'Makassar',
      birth_date: '1998-05-15',
      gender: 'Perempuan',
      phone: '081200000002',
      address: 'Jl. AP Pettarani No. 5, Makassar',
      division: 'Front Office',
      position: 'Leader',
      role: 'admin',
    },
  },
  {
    username: 'peserta1',
    password: 'Peserta123!',
    profile: {
      full_name: 'Andi Baso Rahman',
      university: 'Universitas Negeri Makassar',
      semester: '6',
      major: 'Manajemen',
      birth_place: 'Makassar',
      birth_date: '2001-08-22',
      gender: 'Laki-laki',
      phone: '082345678901',
      address: 'Jl. AP Pettarani No. 25, Makassar',
      division: 'Digital Marketing',
      position: 'Anggota',
      role: 'user',
    },
  },
  {
    username: 'peserta2',
    password: 'Peserta123!',
    profile: {
      full_name: 'Siti Nurhaliza Putri',
      university: 'Universitas Muslim Indonesia',
      semester: '5',
      major: 'Ilmu Komunikasi',
      birth_place: 'Gowa',
      birth_date: '2002-03-10',
      gender: 'Perempuan',
      phone: '083456789012',
      address: 'Jl. Urip Sumoharjo No. 18, Makassar',
      division: 'Content Producer',
      position: 'Anggota',
      role: 'user',
    },
  },
];

// =====================
// STEP 1: Create schema
// =====================
async function createSchema() {
  console.log('\n📦 STEP 1: Creating database schema...');

  const client = new pg.Client({
    host: DB_HOST,
    port: 5432,
    database: 'postgres',
    user: 'postgres.qoyreqxcpjbjqinrniue',
    password: DB_PASSWORD,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    console.log('  ✅ Connected to PostgreSQL');

    // Read and execute schema SQL (only tables, indexes, RLS, triggers - skip storage)
    const schemaSQL = `
      -- PROFILES TABLE
      CREATE TABLE IF NOT EXISTS public.profiles (
        id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
        username TEXT UNIQUE NOT NULL,
        full_name TEXT NOT NULL,
        university TEXT,
        semester TEXT,
        major TEXT,
        birth_place TEXT,
        birth_date DATE,
        gender TEXT CHECK (gender IN ('Laki-laki', 'Perempuan')),
        phone TEXT,
        address TEXT,
        division TEXT NOT NULL DEFAULT 'General',
        position TEXT NOT NULL DEFAULT 'Peserta Magang',
        role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'superadmin')),
        avatar_url TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
      CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
      CREATE INDEX IF NOT EXISTS idx_profiles_division ON public.profiles(division);

      -- ATTENDANCES TABLE
      CREATE TABLE IF NOT EXISTS public.attendances (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
        date DATE NOT NULL DEFAULT CURRENT_DATE,
        check_in_time TIMESTAMPTZ,
        check_out_time TIMESTAMPTZ,
        check_in_photo TEXT,
        check_out_photo TEXT,
        check_in_latitude DOUBLE PRECISION,
        check_in_longitude DOUBLE PRECISION,
        check_out_latitude DOUBLE PRECISION,
        check_out_longitude DOUBLE PRECISION,
        status TEXT NOT NULL DEFAULT 'hadir' CHECK (status IN ('hadir', 'izin', 'sakit', 'alpha')),
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(user_id, date)
      );

      CREATE INDEX IF NOT EXISTS idx_attendances_user_id ON public.attendances(user_id);
      CREATE INDEX IF NOT EXISTS idx_attendances_date ON public.attendances(date);
      CREATE INDEX IF NOT EXISTS idx_attendances_status ON public.attendances(status);
      CREATE INDEX IF NOT EXISTS idx_attendances_user_date ON public.attendances(user_id, date);

      -- LEAVE REQUESTS TABLE
      CREATE TABLE IF NOT EXISTS public.leave_request      cd c:\Users\RISWAN\absensi-rumah-bumn
      node scripts/seed.mjs      cd c:\Users\RISWAN\absensi-rumah-bumn
      node scripts/seed.mjss (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
        type TEXT NOT NULL CHECK (type IN ('izin', 'sakit')),
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        reason TEXT NOT NULL,
        attachment_url TEXT,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        admin_notes TEXT,
        reviewed_by UUID REFERENCES public.profiles(id),
        reviewed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_leave_requests_user_id ON public.leave_requests(user_id);
      CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON public.leave_requests(status);
      CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON public.leave_requests(start_date, end_date);

      -- Enable RLS
      ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.attendances ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;

      -- PROFILES POLICIES
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'profiles_select_all') THEN
          CREATE POLICY "profiles_select_all" ON public.profiles FOR SELECT USING (true);
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'profiles_update_own') THEN
          CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'profiles_insert_own') THEN
          CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'profiles_update_admin') THEN
          CREATE POLICY "profiles_update_admin" ON public.profiles FOR UPDATE USING (
            EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin'))
          );
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'profiles_delete_superadmin') THEN
          CREATE POLICY "profiles_delete_superadmin" ON public.profiles FOR DELETE USING (
            EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'superadmin')
          );
        END IF;
      END $$;

      -- ATTENDANCES POLICIES
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'attendances_select_own') THEN
          CREATE POLICY "attendances_select_own" ON public.attendances FOR SELECT USING (auth.uid() = user_id);
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'attendances_select_admin') THEN
          CREATE POLICY "attendances_select_admin" ON public.attendances FOR SELECT USING (
            EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin'))
          );
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'attendances_insert_own') THEN
          CREATE POLICY "attendances_insert_own" ON public.attendances FOR INSERT WITH CHECK (auth.uid() = user_id);
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'attendances_update_own') THEN
          CREATE POLICY "attendances_update_own" ON public.attendances FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'attendances_insert_admin') THEN
          CREATE POLICY "attendances_insert_admin" ON public.attendances FOR INSERT WITH CHECK (
            EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin'))
          );
        END IF;
      END $$;

      -- LEAVE REQUESTS POLICIES
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'leave_requests_select_own') THEN
          CREATE POLICY "leave_requests_select_own" ON public.leave_requests FOR SELECT USING (auth.uid() = user_id);
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'leave_requests_select_admin') THEN
          CREATE POLICY "leave_requests_select_admin" ON public.leave_requests FOR SELECT USING (
            EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin'))
          );
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'leave_requests_insert_own') THEN
          CREATE POLICY "leave_requests_insert_own" ON public.leave_requests FOR INSERT WITH CHECK (auth.uid() = user_id);
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'leave_requests_update_admin') THEN
          CREATE POLICY "leave_requests_update_admin" ON public.leave_requests FOR UPDATE USING (
            EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin'))
          );
        END IF;
      END $$;

      -- STORAGE BUCKETS (ignore errors if already exist)
      INSERT INTO storage.buckets (id, name, public) VALUES ('attendance-photos', 'attendance-photos', true) ON CONFLICT DO NOTHING;
      INSERT INTO storage.buckets (id, name, public) VALUES ('leave-attachments', 'leave-attachments', true) ON CONFLICT DO NOTHING;

      -- STORAGE POLICIES
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'attendance_photos_insert') THEN
          CREATE POLICY "attendance_photos_insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'attendance-photos' AND auth.role() = 'authenticated');
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'attendance_photos_select') THEN
          CREATE POLICY "attendance_photos_select" ON storage.objects FOR SELECT USING (bucket_id = 'attendance-photos');
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'leave_attachments_insert') THEN
          CREATE POLICY "leave_attachments_insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'leave-attachments' AND auth.role() = 'authenticated');
        END IF;
      END $$;

      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'leave_attachments_select') THEN
          CREATE POLICY "leave_attachments_select" ON storage.objects FOR SELECT USING (bucket_id = 'leave-attachments' AND auth.role() = 'authenticated');
        END IF;
      END $$;

      -- TRIGGER
      CREATE OR REPLACE FUNCTION public.handle_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
      CREATE TRIGGER set_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

      DROP TRIGGER IF EXISTS set_attendances_updated_at ON public.attendances;
      CREATE TRIGGER set_attendances_updated_at BEFORE UPDATE ON public.attendances FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

      DROP TRIGGER IF EXISTS set_leave_requests_updated_at ON public.leave_requests;
      CREATE TRIGGER set_leave_requests_updated_at BEFORE UPDATE ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
    `;

    await client.query(schemaSQL);
    console.log('  ✅ Schema created successfully!');

    // Verify tables exist
    const tableCheck = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name IN ('profiles', 'attendances', 'leave_requests')
      ORDER BY table_name
    `);
    console.log(`  ✅ Tables verified: ${tableCheck.rows.map(r => r.table_name).join(', ')}`);

  } catch (err) {
    console.error(`  ❌ Schema creation failed: ${err.message}`);
    throw err;
  } finally {
    await client.end();
    console.log('  ✅ PostgreSQL connection closed');
  }
}

// =====================
// STEP 2: Create auth users
// =====================
async function createUserWithAdmin(account) {
  const email = `${account.username}@absensi.local`;
  console.log(`\n📝 Creating user: ${account.username} (${email})...`);

  const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: account.password,
    email_confirm: true,
  });

  if (createError) {
    if (createError.message.includes('already') || createError.message.includes('exists')) {
      console.log(`  ⚠️  User ${account.username} already exists, looking up...`);
      const { data: listData } = await supabaseAdmin.auth.admin.listUsers();
      const existingUser = listData?.users?.find(u => u.email === email);
      if (existingUser) {
        console.log(`  ✅ Found existing user: ${existingUser.id}`);
        return existingUser.id;
      }
    }
    console.error(`  ❌ Create user failed: ${createError.message}`);
    return null;
  }

  console.log(`  ✅ User created: ${userData.user.id}`);
  return userData.user.id;
}

// =====================
// STEP 3: Insert seed data
// =====================
function getDateStr(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

function getTimestamp(daysAgo, hour, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function jitter(base, range = 0.0003) {
  return base + (Math.random() - 0.5) * range;
}

async function createProfile(userId, account) {
  console.log(`  📋 Creating profile for ${account.profile.full_name}...`);

  const { error } = await supabaseAdmin.from('profiles').upsert({
    id: userId,
    username: account.username,
    ...account.profile,
  });

  if (error) {
    console.error(`  ❌ Profile failed: ${error.message}`);
    return false;
  }

  console.log(`  ✅ Profile created (role: ${account.profile.role})`);
  return true;
}

async function createAttendanceData(userId, username) {
  console.log(`\n📊 Creating attendance data for ${username}...`);

  const attendances = [];
  let count = 0;

  for (let daysAgo = 1; count < 10; daysAgo++) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    const day = d.getDay();
    if (day === 0 || day === 6) continue;

    const date = getDateStr(daysAgo);
    const checkInMin = Math.floor(Math.random() * 25);
    const checkOutMin = Math.floor(Math.random() * 30);

    attendances.push({
      user_id: userId,
      date,
      check_in_time: getTimestamp(daysAgo, 8, checkInMin),
      check_out_time: getTimestamp(daysAgo, 17, checkOutMin),
      check_in_latitude: jitter(OFFICE_LAT),
      check_in_longitude: jitter(OFFICE_LNG),
      check_out_latitude: jitter(OFFICE_LAT),
      check_out_longitude: jitter(OFFICE_LNG),
      status: 'hadir',
    });

    count++;
  }

  const { error } = await supabaseAdmin.from('attendances').upsert(attendances, {
    onConflict: 'user_id,date',
  });

  if (error) {
    console.error(`  ❌ Attendance failed: ${error.message}`);
  } else {
    console.log(`  ✅ ${attendances.length} attendance records created`);
  }
}

async function createLeaveRequests(userId, username, adminId) {
  console.log(`\n📋 Creating leave requests for ${username}...`);

  const leaveRequests = [
    {
      user_id: userId,
      type: 'izin',
      start_date: getDateStr(20),
      end_date: getDateStr(20),
      reason: 'Keperluan keluarga yang mendesak',
      status: 'approved',
      reviewed_by: adminId,
      reviewed_at: getTimestamp(19, 9, 0),
    },
    {
      user_id: userId,
      type: 'sakit',
      start_date: getDateStr(30),
      end_date: getDateStr(29),
      reason: 'Demam tinggi, perlu istirahat sesuai anjuran dokter',
      status: 'approved',
      reviewed_by: adminId,
      reviewed_at: getTimestamp(29, 10, 30),
    },
    {
      user_id: userId,
      type: 'izin',
      start_date: getDateStr(-5),
      end_date: getDateStr(-5),
      reason: 'Menghadiri seminar kampus tentang Kewirausahaan Digital',
      status: 'pending',
    },
  ];

  const { error } = await supabaseAdmin.from('leave_requests').insert(leaveRequests);

  if (error) {
    console.error(`  ❌ Leave requests failed: ${error.message}`);
  } else {
    console.log(`  ✅ ${leaveRequests.length} leave requests created`);
  }
}

async function main() {
  console.log('============================================');
  console.log('🚀 SEEDING SUPABASE DATABASE');
  console.log('   Sistem Absensi Digital - Rumah BUMN');
  console.log('============================================');

  // Step 1: Create schema
  await createSchema();

  // Wait briefly for PostgREST cache to refresh
  console.log('\n⏳ Waiting for schema cache to refresh...');
  await new Promise(r => setTimeout(r, 3000));

  // Step 2: Create auth users & profiles
  console.log('\n👤 STEP 2: Creating auth users & profiles...');
  const userIds = {};
  for (const account of ACCOUNTS) {
    const userId = await createUserWithAdmin(account);
    if (userId) {
      userIds[account.username] = userId;
      await createProfile(userId, account);
    }
  }

  const adminId = userIds['frontoffice'];
  if (!adminId) {
    console.error('\n❌ Front Office account not created. Cannot continue.');
    return;
  }

  // Step 3: Create sample data
  console.log('\n📊 STEP 3: Creating sample data...');

  for (const [username, userId] of Object.entries(userIds)) {
    await createAttendanceData(userId, username);
  }

  for (const [username, userId] of Object.entries(userIds)) {
    if (username !== 'frontoffice' && username !== 'pimpinan') {
      await createLeaveRequests(userId, username, adminId);
    }
  }

  console.log('\n============================================');
  console.log('✅ SEEDING COMPLETE!');
  console.log('============================================');
  console.log('\n📋 Akun Testing:');
  console.log('┌────────────────┬──────────────────┬─────────────────┐');
  console.log('│ Username       │ Password         │ Role            │');
  console.log('├────────────────┼──────────────────┼─────────────────┤');
  console.log('│ pimpinan       │ Pimpinan123!     │ Pimpinan RB     │');
  console.log('│ frontoffice    │ FrontOffice123!  │ Front Office    │');
  console.log('│ peserta1       │ Peserta123!      │ Peserta Magang  │');
  console.log('│ peserta2       │ Peserta123!      │ Peserta Magang  │');
  console.log('└────────────────┴──────────────────┴─────────────────┘');
  console.log('\n🌐 Login di: http://localhost:3000/login');
  console.log('\n📝 Data yang dibuat:');
  console.log('  • 4 akun (1 pimpinan + 1 front office + 2 peserta magang)');
  console.log('  • 10 hari absensi per user (total 40 record)');
  console.log('  • 3 pengajuan izin per peserta magang (2 approved + 1 pending)');
}

main().catch(console.error);
