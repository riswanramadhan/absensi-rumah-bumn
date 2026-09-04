-- Normalisasi nomor WhatsApp lama ke format Indonesia +62.
-- Aman dijalankan berulang kali di Supabase SQL Editor.

UPDATE public.profiles
SET phone = CASE
  WHEN regexp_replace(phone, '[^0-9]', '', 'g') ~ '^62[0-9]+$'
    THEN '+' || regexp_replace(phone, '[^0-9]', '', 'g')
  WHEN regexp_replace(phone, '[^0-9]', '', 'g') ~ '^0[0-9]+$'
    THEN '+62' || substr(regexp_replace(phone, '[^0-9]', '', 'g'), 2)
  WHEN regexp_replace(phone, '[^0-9]', '', 'g') ~ '^8[0-9]+$'
    THEN '+62' || regexp_replace(phone, '[^0-9]', '', 'g')
  ELSE phone
END
WHERE phone IS NOT NULL
  AND btrim(phone) <> '';

-- Semua nomor Indonesia yang valid sekarang harus dimulai dengan +62.
SELECT id, username, full_name, phone
FROM public.profiles
WHERE phone IS NOT NULL
  AND btrim(phone) <> ''
ORDER BY full_name;
