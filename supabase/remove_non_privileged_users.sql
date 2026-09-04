-- =============================================================================
-- HAPUS SEMUA USER KECUALI ADMINISTRATOR SISTEM DAN PIMPINAN SISTEM
-- =============================================================================
-- Jalankan SELURUH file ini sekaligus di Supabase SQL Editor sebagai postgres.
--
-- User yang dipertahankan hanya auth.users yang profile-nya memiliki salah satu
-- role berikut:
--   1. administrator_sistem
--   2. pimpinan_sistem
--   3. superadmin / pimpinan (alias lama yang juga tetap dipertahankan)
--
-- User tanpa profile, peserta_magang, serta role lain akan dihapus. Skrip ini
-- tidak memakai temporary table, sehingga aman dijalankan dari Supabase SQL
-- Editor dan tidak lagi bergantung pada tabel sementara antar-statement.
--
-- Foto/file Storage TIDAK dihapus dengan SQL. Menghapus storage.objects secara
-- langsung hanya menghapus metadata dan dapat meninggalkan file yatim. Query
-- terakhir menampilkan file yang perlu dihapus dari Supabase Storage Dashboard.
-- =============================================================================

-- PRATINJAU: periksa tepat user yang akan dipertahankan dan dihapus.
SELECT
  u.id,
  u.email,
  p.username,
  p.full_name,
  p.role,
  CASE
    WHEN p.role IN ('administrator_sistem', 'pimpinan_sistem', 'superadmin', 'pimpinan') THEN 'DIPERTAHANKAN'
    ELSE 'AKAN DIHAPUS'
  END AS tindakan
FROM auth.users AS u
LEFT JOIN public.profiles AS p ON p.id = u.id
ORDER BY tindakan DESC, p.role NULLS FIRST, u.email NULLS LAST;

-- PENGHAPUSAN ATOMIK. Jika salah satu validasi gagal, seluruh perubahan batal.
DO $cleanup$
DECLARE
  v_privileged_count INTEGER;
  v_target_count INTEGER;
  v_deleted_count INTEGER;
  v_column TEXT;
BEGIN
  -- Menghindari perubahan role/user di tengah proses.
  LOCK TABLE auth.users IN SHARE ROW EXCLUSIVE MODE;
  LOCK TABLE public.profiles IN SHARE ROW EXCLUSIVE MODE;

  SELECT COUNT(*)
    INTO v_privileged_count
  FROM public.profiles AS p
  JOIN auth.users AS u ON u.id = p.id
  WHERE p.role IN ('administrator_sistem', 'pimpinan_sistem', 'superadmin', 'pimpinan');

  IF v_privileged_count < 1 THEN
    RAISE EXCEPTION
      'DIBATALKAN: tidak ditemukan auth user ber-role administrator_sistem atau pimpinan_sistem.';
  END IF;

  SELECT COUNT(*)
    INTO v_target_count
  FROM auth.users AS u
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = u.id
      AND p.role IN ('administrator_sistem', 'pimpinan_sistem', 'superadmin', 'pimpinan')
  );

  -- Bersihkan kolom referensi approval yang nullable. Kolom berbeda tersedia
  -- tergantung migration yang telah diterapkan, sehingga diperiksa satu per satu.
  IF to_regclass('public.leave_requests') IS NOT NULL THEN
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
          || 'SET %1$I = NULL '
          || 'WHERE EXISTS (SELECT 1 FROM public.profiles AS p '
          || 'WHERE p.id = lr.%1$I '
          || 'AND p.role NOT IN (''administrator_sistem'', ''pimpinan_sistem'', ''superadmin'', ''pimpinan''))',
          v_column
        );
      END IF;
    END LOOP;
  END IF;

  -- Hari libur tetap dipertahankan, tetapi pembuatnya boleh dihapus.
  IF to_regclass('public.holidays') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'holidays'
        AND column_name = 'created_by'
    )
  THEN
    UPDATE public.holidays AS h
    SET created_by = NULL
    WHERE EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = h.created_by
        AND p.role NOT IN ('administrator_sistem', 'pimpinan_sistem', 'superadmin', 'pimpinan')
    );
  END IF;

  -- Bersihkan notifikasi milik target dan reference_id ke pengajuan target.
  -- notifications dibuat oleh migration_feature_update.sql dan mungkin belum
  -- ada pada database lama, sehingga seluruh operasi dibuat kondisional.
  IF to_regclass('public.notifications') IS NOT NULL THEN
    UPDATE public.notifications AS n
    SET reference_id = NULL
    WHERE n.reference_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.leave_requests AS lr
        JOIN public.profiles AS p ON p.id = lr.user_id
        WHERE lr.id = n.reference_id
          AND p.role NOT IN ('administrator_sistem', 'pimpinan_sistem', 'superadmin', 'pimpinan')
      );

    DELETE FROM public.notifications AS n
    WHERE EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = n.user_id
        AND p.role NOT IN ('administrator_sistem', 'pimpinan_sistem', 'superadmin', 'pimpinan')
    );
  END IF;

  -- Hapus dari auth.users. FK profiles.id -> auth.users.id ON DELETE CASCADE
  -- menghapus profile, attendance, dan leave request milik target.
  DELETE FROM auth.users AS u
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = u.id
      AND p.role IN ('administrator_sistem', 'pimpinan_sistem', 'superadmin', 'pimpinan')
  );

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

  IF v_deleted_count <> v_target_count THEN
    RAISE EXCEPTION
      'DIBATALKAN: jumlah user terhapus (%) tidak sesuai kandidat (%).',
      v_deleted_count,
      v_target_count;
  END IF;

  -- Validasi akhir sebelum DO block selesai/commit.
  IF EXISTS (
    SELECT 1
    FROM auth.users AS u
    LEFT JOIN public.profiles AS p ON p.id = u.id
    WHERE p.id IS NULL
       OR p.role NOT IN ('administrator_sistem', 'pimpinan_sistem', 'superadmin', 'pimpinan')
  ) THEN
    RAISE EXCEPTION
      'DIBATALKAN: masih ada user non-istimewa setelah proses penghapusan.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM auth.users AS u
    JOIN public.profiles AS p ON p.id = u.id
    WHERE p.role IN ('administrator_sistem', 'pimpinan_sistem', 'superadmin', 'pimpinan')
  ) THEN
    RAISE EXCEPTION
      'DIBATALKAN: tidak ada akun istimewa yang tersisa.';
  END IF;

  RAISE NOTICE
    'Selesai: % user non-istimewa dihapus. Administrator dan pimpinan dipertahankan.',
    v_deleted_count;
END
$cleanup$;

-- VERIFIKASI AKHIR: hanya role istimewa/alias lama yang tersisa dan sisa = 0.
SELECT p.role, COUNT(*) AS jumlah_user
FROM auth.users AS u
JOIN public.profiles AS p ON p.id = u.id
GROUP BY p.role
ORDER BY p.role;

SELECT COUNT(*) AS user_non_istimewa_tersisa
FROM auth.users AS u
LEFT JOIN public.profiles AS p ON p.id = u.id
WHERE p.id IS NULL
   OR p.role NOT IN ('administrator_sistem', 'pimpinan_sistem', 'superadmin', 'pimpinan');

-- Audit file Storage yang mungkin perlu dibersihkan secara manual dari Storage
-- Dashboard. Ini tidak memengaruhi hasil penghapusan auth user di atas.
SELECT o.bucket_id, o.name AS storage_path
FROM storage.objects AS o
WHERE o.bucket_id IN ('attendance-photos', 'leave-attachments', 'profile-avatars')
  AND split_part(o.name, '/', 1) ~*
    '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  AND NOT EXISTS (
    SELECT 1
    FROM auth.users AS u
    WHERE u.id::text = split_part(o.name, '/', 1)
  )
ORDER BY o.bucket_id, o.name;
