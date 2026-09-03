-- ============================================================================
-- HAPUS SEMUA PENGGUNA NON-ISTIMEWA
-- Pertahankan HANYA role: administrator_sistem dan pimpinan_sistem
-- ============================================================================
-- Jalankan sebagai postgres melalui Supabase SQL Editor.
-- Prasyarat: migration_pimpinan_role.sql sudah diterapkan sehingga kedua role
-- istimewa dikenali oleh constraint profiles_role_check.
--
-- PENTING TENTANG STORAGE:
-- Supabase melarang DELETE langsung pada storage.objects karena hanya menghapus
-- metadata Postgres dan meninggalkan berkas yatim di object storage. Oleh sebab
-- itu skrip ini bersifat fail-closed: bila masih ada berkas milik kandidat, tidak
-- ada pengguna yang dihapus. Hapus path yang tampil pada preview melalui
-- Supabase Storage API/Dashboard, kemudian jalankan ulang skrip ini.
--
-- Seluruh upload aplikasi saat ini memakai awalan path "<user_uuid>/..." pada
-- bucket attendance-photos, leave-attachments, dan profile-avatars. Pemeriksaan
-- transaksi juga memakai owner_id/owner bila kolom tersebut tersedia.

-- ----------------------------------------------------------------------------
-- 1. PREFLIGHT / PREVIEW (READ-ONLY)
-- Jalankan bagian ini dahulu secara terpisah bila ingin meninjau kandidat.
-- ----------------------------------------------------------------------------

-- Kedua baris role istimewa wajib muncul dan masing-masing berjumlah >= 1.
SELECT
  p.role,
  COUNT(*) AS jumlah_profile,
  COUNT(u.id) AS jumlah_auth_user
FROM public.profiles AS p
LEFT JOIN auth.users AS u ON u.id = p.id
WHERE p.role IN ('administrator_sistem', 'pimpinan_sistem')
GROUP BY p.role
ORDER BY p.role;

-- Daftar tepat pengguna yang akan dihapus. Auth user tanpa profile juga masuk.
SELECT
  u.id,
  u.email,
  COALESCE(p.username, '(tanpa profile)') AS username,
  COALESCE(p.full_name, '(tanpa profile)') AS full_name,
  COALESCE(p.role, '(tanpa profile)') AS role
FROM auth.users AS u
LEFT JOIN public.profiles AS p ON p.id = u.id
WHERE p.id IS NULL
   OR p.role NOT IN ('administrator_sistem', 'pimpinan_sistem')
ORDER BY p.role NULLS FIRST, u.email NULLS LAST, u.id;

-- Preview path Storage berdasarkan konvensi upload aplikasi.
-- Hapus hasil ini melalui Storage API/Dashboard, BUKAN DELETE SQL.
WITH kandidat AS (
  SELECT u.id
  FROM auth.users AS u
  LEFT JOIN public.profiles AS p ON p.id = u.id
  WHERE p.id IS NULL
     OR p.role NOT IN ('administrator_sistem', 'pimpinan_sistem')
)
SELECT o.bucket_id, o.name
FROM storage.objects AS o
JOIN kandidat AS k ON split_part(o.name, '/', 1) = k.id::text
WHERE o.bucket_id IN (
  'attendance-photos',
  'leave-attachments',
  'profile-avatars'
)
ORDER BY o.bucket_id, o.name;

-- ----------------------------------------------------------------------------
-- 2. EKSEKUSI ATOMIK
-- Semua perubahan dibatalkan otomatis bila satu pemeriksaan gagal.
-- ----------------------------------------------------------------------------

BEGIN;

SET LOCAL lock_timeout = '15s';
SET LOCAL statement_timeout = '5min';

-- Cegah user baru atau perubahan role masuk di antara snapshot dan DELETE.
LOCK TABLE auth.users IN SHARE ROW EXCLUSIVE MODE;
LOCK TABLE public.profiles IN SHARE ROW EXCLUSIVE MODE;

-- Snapshot role istimewa yang wajib tetap ada sampai akhir transaksi.
CREATE TEMP TABLE _privileged_users (
  id UUID PRIMARY KEY,
  role TEXT NOT NULL
) ON COMMIT DROP;

INSERT INTO _privileged_users (id, role)
SELECT p.id, p.role
FROM public.profiles AS p
JOIN auth.users AS u ON u.id = p.id
WHERE p.role IN ('administrator_sistem', 'pimpinan_sistem');

-- Snapshot target dibuat satu kali agar semua operasi memakai himpunan yang sama.
CREATE TEMP TABLE _users_to_remove (
  id UUID PRIMARY KEY,
  email TEXT,
  username TEXT,
  full_name TEXT,
  role TEXT
) ON COMMIT DROP;

INSERT INTO _users_to_remove (id, email, username, full_name, role)
SELECT u.id, u.email, p.username, p.full_name, p.role
FROM auth.users AS u
LEFT JOIN public.profiles AS p ON p.id = u.id
WHERE p.id IS NULL
   OR p.role NOT IN ('administrator_sistem', 'pimpinan_sistem');

-- Snapshot pengajuan target diperlukan untuk membersihkan reference_id notifikasi
-- milik user yang dipertahankan sebelum leave_requests terhapus via CASCADE.
CREATE TEMP TABLE _leave_requests_to_remove (
  id UUID PRIMARY KEY
) ON COMMIT DROP;

INSERT INTO _leave_requests_to_remove (id)
SELECT lr.id
FROM public.leave_requests AS lr
JOIN _users_to_remove AS target ON target.id = lr.user_id;

-- Pemeriksaan eksplisit: fail closed bila salah satu role istimewa tidak ada.
DO $$
DECLARE
  v_admin_count INTEGER;
  v_pimpinan_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_admin_count
  FROM _privileged_users
  WHERE role = 'administrator_sistem';

  SELECT COUNT(*) INTO v_pimpinan_count
  FROM _privileged_users
  WHERE role = 'pimpinan_sistem';

  IF v_admin_count < 1 THEN
    RAISE EXCEPTION
      'DIBATALKAN: tidak ditemukan auth user dengan role administrator_sistem.';
  END IF;

  IF v_pimpinan_count < 1 THEN
    RAISE EXCEPTION
      'DIBATALKAN: tidak ditemukan auth user dengan role pimpinan_sistem.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM _users_to_remove AS target
    JOIN _privileged_users AS privileged USING (id)
  ) THEN
    RAISE EXCEPTION
      'DIBATALKAN: snapshot target memuat pengguna dengan role istimewa.';
  END IF;
END
$$;

-- Pastikan jalur CASCADE inti benar-benar terpasang sesuai schema/migration.
DO $$
DECLARE
  v_notifications_table REGCLASS := to_regclass('public.notifications');
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint AS c
    JOIN pg_attribute AS a
      ON a.attrelid = c.conrelid
     AND a.attnum = c.conkey[1]
    WHERE c.contype = 'f'
      AND c.conrelid = 'public.profiles'::regclass
      AND c.confrelid = 'auth.users'::regclass
      AND cardinality(c.conkey) = 1
      AND a.attname = 'id'
      AND c.confdeltype = 'c'
  ) THEN
    RAISE EXCEPTION
      'DIBATALKAN: FK profiles.id -> auth.users.id tidak memakai ON DELETE CASCADE.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint AS c
    JOIN pg_attribute AS a
      ON a.attrelid = c.conrelid
     AND a.attnum = c.conkey[1]
    WHERE c.contype = 'f'
      AND c.conrelid = 'public.attendances'::regclass
      AND c.confrelid = 'public.profiles'::regclass
      AND cardinality(c.conkey) = 1
      AND a.attname = 'user_id'
      AND c.confdeltype = 'c'
  ) THEN
    RAISE EXCEPTION
      'DIBATALKAN: FK attendances.user_id -> profiles.id tidak memakai ON DELETE CASCADE.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint AS c
    JOIN pg_attribute AS a
      ON a.attrelid = c.conrelid
     AND a.attnum = c.conkey[1]
    WHERE c.contype = 'f'
      AND c.conrelid = 'public.leave_requests'::regclass
      AND c.confrelid = 'public.profiles'::regclass
      AND cardinality(c.conkey) = 1
      AND a.attname = 'user_id'
      AND c.confdeltype = 'c'
  ) THEN
    RAISE EXCEPTION
      'DIBATALKAN: FK leave_requests.user_id -> profiles.id tidak memakai ON DELETE CASCADE.';
  END IF;

  IF v_notifications_table IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM pg_constraint AS c
    JOIN pg_attribute AS a
      ON a.attrelid = c.conrelid
     AND a.attnum = c.conkey[1]
    WHERE c.contype = 'f'
      AND c.conrelid = v_notifications_table
      AND c.confrelid = 'public.profiles'::regclass
      AND cardinality(c.conkey) = 1
      AND a.attname = 'user_id'
      AND c.confdeltype = 'c'
  ) THEN
    RAISE EXCEPTION
      'DIBATALKAN: FK notifications.user_id -> profiles.id tidak memakai ON DELETE CASCADE.';
  END IF;
END
$$;

-- Susun manifest Storage secara defensif. storage.objects hanya dibaca.
CREATE TEMP TABLE _storage_objects_to_remove (
  bucket_id TEXT NOT NULL,
  name TEXT NOT NULL,
  PRIMARY KEY (bucket_id, name)
) ON COMMIT DROP;

INSERT INTO _storage_objects_to_remove (bucket_id, name)
SELECT o.bucket_id, o.name
FROM storage.objects AS o
JOIN _users_to_remove AS target
  ON split_part(o.name, '/', 1) = target.id::text
WHERE o.bucket_id IN (
  'attendance-photos',
  'leave-attachments',
  'profile-avatars'
)
ON CONFLICT DO NOTHING;

-- Tangkap objek berdasarkan owner_id/owner juga, termasuk dari bucket lain.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'storage'
      AND table_name = 'objects'
      AND column_name = 'owner_id'
  ) THEN
    EXECUTE $sql$
      INSERT INTO _storage_objects_to_remove (bucket_id, name)
      SELECT o.bucket_id, o.name
      FROM storage.objects AS o
      JOIN _users_to_remove AS target
        ON o.owner_id = target.id::text
      ON CONFLICT DO NOTHING
    $sql$;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'storage'
      AND table_name = 'objects'
      AND column_name = 'owner'
  ) THEN
    EXECUTE $sql$
      INSERT INTO _storage_objects_to_remove (bucket_id, name)
      SELECT o.bucket_id, o.name
      FROM storage.objects AS o
      JOIN _users_to_remove AS target
        ON o.owner::text = target.id::text
      ON CONFLICT DO NOTHING
    $sql$;
  END IF;
END
$$;

-- Jangan pernah membuat orphan object dengan DELETE SQL.
DO $$
DECLARE
  v_storage_count BIGINT;
  v_storage_sample TEXT;
BEGIN
  SELECT COUNT(*) INTO v_storage_count
  FROM _storage_objects_to_remove;

  IF v_storage_count > 0 THEN
    SELECT string_agg(item, E'\n')
    INTO v_storage_sample
    FROM (
      SELECT bucket_id || '/' || name AS item
      FROM _storage_objects_to_remove
      ORDER BY bucket_id, name
      LIMIT 20
    ) AS sample;

    RAISE EXCEPTION USING
      MESSAGE = format(
        'DIBATALKAN: masih ada %s objek Storage milik user target.',
        v_storage_count
      ),
      DETAIL = v_storage_sample,
      HINT = 'Hapus path tersebut melalui Supabase Storage API/Dashboard, lalu jalankan ulang skrip ini.';
  END IF;
END
$$;

-- Bucket kustom juga dapat dimiliki user pada versi Storage tertentu. Bucket
-- aplikasi normal dibuat lewat migration dan owner-nya kosong, tetapi skrip
-- tetap fail-closed bila menemukan bucket milik user target.
CREATE TEMP TABLE _storage_buckets_owned_by_target (
  id TEXT PRIMARY KEY
) ON COMMIT DROP;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'storage' AND table_name = 'buckets' AND column_name = 'owner_id'
  ) THEN
    EXECUTE $sql$
      INSERT INTO _storage_buckets_owned_by_target (id)
      SELECT b.id::text
      FROM storage.buckets AS b
      JOIN _users_to_remove AS target ON b.owner_id::text = target.id::text
      ON CONFLICT DO NOTHING
    $sql$;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'storage' AND table_name = 'buckets' AND column_name = 'owner'
  ) THEN
    EXECUTE $sql$
      INSERT INTO _storage_buckets_owned_by_target (id)
      SELECT b.id::text
      FROM storage.buckets AS b
      JOIN _users_to_remove AS target ON b.owner::text = target.id::text
      ON CONFLICT DO NOTHING
    $sql$;
  END IF;
END
$$;

DO $$
DECLARE
  v_bucket_list TEXT;
BEGIN
  SELECT string_agg(id, ', ' ORDER BY id) INTO v_bucket_list
  FROM _storage_buckets_owned_by_target;

  IF v_bucket_list IS NOT NULL THEN
    RAISE EXCEPTION USING
      MESSAGE = 'DIBATALKAN: user target masih memiliki satu atau lebih Storage bucket.',
      DETAIL = v_bucket_list,
      HINT = 'Alihkan atau hapus bucket tersebut melalui Supabase Storage API/Dashboard, lalu jalankan ulang skrip ini.';
  END IF;
END
$$;

-- Bersihkan FK nullable yang TIDAK memiliki ON DELETE CASCADE.
-- Kolom hasil migration diperiksa satu per satu agar skrip tetap rerunnable pada
-- database yang belum menerapkan seluruh migration opsional.
DO $$
DECLARE
  v_column TEXT;
BEGIN
  FOREACH v_column IN ARRAY ARRAY[
    'delivered_by',
    'reviewed_by',
    'hold_by',
    'verified_by',
    'approved_by',
    'rejected_by'
  ]
  LOOP
    IF EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'leave_requests'
        AND column_name = v_column
    ) THEN
      EXECUTE format(
        'UPDATE public.leave_requests AS lr '
        'SET %1$I = NULL '
        'FROM _users_to_remove AS target '
        'WHERE lr.%1$I = target.id',
        v_column
      );
    END IF;
  END LOOP;

  -- Pembuat hari libur dapat dihapus tanpa menghapus data hari liburnya.
  IF to_regclass('public.holidays') IS NOT NULL AND EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'holidays'
      AND column_name = 'created_by'
  ) THEN
    EXECUTE $sql$
      UPDATE public.holidays AS h
      SET created_by = NULL
      FROM _users_to_remove AS target
      WHERE h.created_by = target.id
    $sql$;
  END IF;

  -- Notifikasi milik target terhapus melalui notifications.user_id CASCADE.
  -- Notifikasi milik user yang dipertahankan boleh tetap ada, tetapi referensi
  -- ke leave request target harus dinetralkan agar tidak menjadi dangling ID.
  IF to_regclass('public.notifications') IS NOT NULL AND EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'notifications'
      AND column_name = 'reference_id'
  ) THEN
    EXECUTE $sql$
      UPDATE public.notifications AS n
      SET reference_id = NULL
      FROM _leave_requests_to_remove AS target_request
      WHERE n.reference_id = target_request.id
    $sql$;
  END IF;
END
$$;

-- Penghapusan utama: profiles, attendances, leave_requests, dan notifications
-- milik target mengikuti rantai ON DELETE CASCADE yang telah diverifikasi.
DO $$
DECLARE
  v_expected BIGINT;
  v_deleted BIGINT;
BEGIN
  SELECT COUNT(*) INTO v_expected FROM _users_to_remove;

  DELETE FROM auth.users AS u
  USING _users_to_remove AS target
  WHERE u.id = target.id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;

  IF v_deleted <> v_expected THEN
    RAISE EXCEPTION
      'DIBATALKAN: jumlah auth user terhapus (%) tidak sama dengan target (%).',
      v_deleted,
      v_expected;
  END IF;
END
$$;

-- Verifikasi di dalam transaksi; kegagalan apa pun memicu ROLLBACK.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM auth.users AS u
    LEFT JOIN public.profiles AS p ON p.id = u.id
    WHERE p.id IS NULL
       OR p.role NOT IN ('administrator_sistem', 'pimpinan_sistem')
  ) THEN
    RAISE EXCEPTION
      'DIBATALKAN: masih ada auth user non-istimewa setelah DELETE.';
  END IF;

  IF EXISTS (
    SELECT id, role FROM _privileged_users
    EXCEPT
    SELECT p.id, p.role
    FROM public.profiles AS p
    JOIN auth.users AS u ON u.id = p.id
  ) THEN
    RAISE EXCEPTION
      'DIBATALKAN: satu atau lebih pengguna istimewa berubah atau terhapus.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE role = 'administrator_sistem'
  ) OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE role = 'pimpinan_sistem'
  ) THEN
    RAISE EXCEPTION
      'DIBATALKAN: verifikasi akhir tidak menemukan kedua role istimewa.';
  END IF;
END
$$;

COMMIT;

-- ----------------------------------------------------------------------------
-- 3. VERIFIKASI AKHIR (READ-ONLY)
-- Hasil yang benar: dua role istimewa tetap ada dan non_privileged_remaining = 0.
-- ----------------------------------------------------------------------------

SELECT
  p.role,
  COUNT(*) AS jumlah_profile,
  COUNT(u.id) AS jumlah_auth_user
FROM public.profiles AS p
LEFT JOIN auth.users AS u ON u.id = p.id
WHERE p.role IN ('administrator_sistem', 'pimpinan_sistem')
GROUP BY p.role
ORDER BY p.role;

SELECT COUNT(*) AS non_privileged_remaining
FROM auth.users AS u
LEFT JOIN public.profiles AS p ON p.id = u.id
WHERE p.id IS NULL
   OR p.role NOT IN ('administrator_sistem', 'pimpinan_sistem');

-- Idealnya 0. Hasil > 0 menandakan object berawalan UUID yang sudah yatim
-- (dapat berasal dari penghapusan lama di luar skrip ini).
SELECT COUNT(*) AS potential_orphaned_user_objects
FROM storage.objects AS o
WHERE o.bucket_id IN (
  'attendance-photos',
  'leave-attachments',
  'profile-avatars'
)
  AND split_part(o.name, '/', 1) ~*
    '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  AND NOT EXISTS (
    SELECT 1
    FROM auth.users AS u
    WHERE u.id::text = split_part(o.name, '/', 1)
  );
