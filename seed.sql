-- =====================================================================
-- Seed Data: Sistem Monitoring Ibadah Santri & Siswa TPQ Ulul Albab
-- Jalankan setelah schema.sql di Neon SQL Editor.
--
-- PENTING (KEAMANAN PASSWORD):
-- Ganti nilai '<HASH_DARI_SCRYPT_ATAU_BCRYPT>' dengan hasil hash password
-- yang dibuat di server (contoh Node.js crypto.scryptSync / bcrypt).
-- Jangan menyimpan password plaintext di repository.
-- Contoh generate hash scrypt di terminal Node.js:
--   node -e "const c=require('crypto'),s=c.randomBytes(16).toString('hex');console.log(s+':'+c.scryptSync('GANTI_PASSWORD_KUAT',s,64).toString('hex'))"
-- =====================================================================

-- 1. Seed 4 Akun Pengguna (Admin, Guru/Pembina, Kepsek, Orang Tua)
INSERT INTO users (username, password_hash, nama_lengkap, role) VALUES
  ('admin',   '<GANTI_HASH_SCRYPT_ADMIN>',  'H. Ahmad Fauzi (Admin)',         'admin'),
  ('ustadz',  '<GANTI_HASH_SCRYPT_GURU>',   'Ustadz Salman Al-Farisi',        'guru'),
  ('kepsek',  '<GANTI_HASH_SCRYPT_KEPSEK>', 'KH. Ridwan Kamiluddin (Kepsek)', 'kepsek'),
  ('ortu',    '<GANTI_HASH_SCRYPT_ORTU>',   'Ibu Siti Aminah (Wali Aisyah)',  'ortu')
ON CONFLICT (username) DO NOTHING;

-- 2. Seed 6 Data Santri & Siswa TPQ
INSERT INTO santri (nis, nama_lengkap, kelas_kamar, nama_wali, no_wa_wali, wali_user_id) VALUES
  ('UA-2026-001', 'Aisyah Putri Ramadhani', 'Tahfidz A',      'Ibu Siti Aminah',     '6281234567801', (SELECT id FROM users WHERE username = 'ortu')),
  ('UA-2026-002', 'Muhammad Rizky Pratama', 'Asrama Putra 1', 'Bapak Hendra Wijaya', '6281234567802', NULL),
  ('UA-2026-003', 'Nabila Azzahra',         'Tahfidz A',      'Ibu Dewi Lestari',    '6281234567803', NULL),
  ('UA-2026-004', 'Fajar Sidik Maulana',    'Asrama Putra 1', 'Bapak Agus Salim',    '6281234567804', NULL),
  ('UA-2026-005', 'Siti Khadijah',          'Iqro'' 4',       'Ibu Nurul Hidayah',   '6281234567805', NULL),
  ('UA-2026-006', 'Zaidan Al-Farizi',       'Iqro'' 4',       'Bapak Budi Santoso',  '6281234567806', NULL)
ON CONFLICT (nis) DO NOTHING;

-- 3. Seed 9 Item Master Ibadah
INSERT INTO master_ibadah (nama_ibadah, kategori, bobot_poin, urutan) VALUES
  ('Shalat Subuh',            'wajib',   20, 1),
  ('Shalat Dzuhur',           'wajib',   15, 2),
  ('Shalat Ashar',            'wajib',   15, 3),
  ('Shalat Maghrib',          'wajib',   15, 4),
  ('Shalat Isya',             'wajib',   15, 5),
  ('Shalat Dhuha',            'sunnah',  12, 6),
  ('Dzikir Pagi & Petang',    'sunnah',  10, 7),
  ('Tilawah Al-Qur''an',      'tilawah', 15, 8),
  ('Berbakti / Adab Harian',  'adab',    10, 9)
ON CONFLICT (nama_ibadah) DO NOTHING;

-- 4. Seed Riwayat log_ibadah 7 Hari Terakhir (dinamis relatif terhadap CURRENT_DATE)
WITH tanggal_series AS (
  SELECT (CURRENT_DATE - offs)::date AS tgl, offs
  FROM generate_series(0, 6) AS offs
),
santri_list AS (
  SELECT id, nis, ROW_NUMBER() OVER (ORDER BY nis) AS s_idx FROM santri
),
ibadah_list AS (
  SELECT id, kategori, bobot_poin, urutan FROM master_ibadah
),
matrix AS (
  SELECT
    s.id AS santri_id,
    i.id AS ibadah_id,
    i.bobot_poin,
    t.tgl,
    CASE
      -- Aisyah Putri Ramadhani: sangat disiplin (streak 7 hari)
      WHEN s.nis = 'UA-2026-001' AND (i.urutan + t.offs) % 11 = 0 THEN 'munfarid'
      WHEN s.nis = 'UA-2026-001' THEN 'berjamaah'

      -- Nabila Azzahra: sangat konsisten, sesekali udzur
      WHEN s.nis = 'UA-2026-003' AND i.kategori = 'wajib' AND t.offs = 3 AND i.urutan = 2 THEN 'munfarid'
      WHEN s.nis = 'UA-2026-003' AND i.urutan = 6 AND t.offs IN (2, 5) THEN 'munfarid'
      WHEN s.nis = 'UA-2026-003' THEN 'berjamaah'

      -- Muhammad Rizky Pratama: baik, beberapa shalat munfarid & terlambat
      WHEN s.nis = 'UA-2026-002' AND i.urutan = 1 AND t.offs IN (1, 4) THEN 'terlambat'
      WHEN s.nis = 'UA-2026-002' AND i.urutan IN (2, 3, 6) AND t.offs % 2 = 0 THEN 'munfarid'
      WHEN s.nis = 'UA-2026-002' AND i.urutan = 7 AND t.offs = 2 THEN 'tidak'
      WHEN s.nis = 'UA-2026-002' THEN 'berjamaah'

      -- Fajar Sidik Maulana: berkembang baik
      WHEN s.nis = 'UA-2026-004' AND i.urutan = 1 AND t.offs = 2 THEN 'tidak'
      WHEN s.nis = 'UA-2026-004' AND i.urutan IN (1, 5) AND t.offs IN (0, 3, 5) THEN 'terlambat'
      WHEN s.nis = 'UA-2026-004' AND i.kategori IN ('sunnah', 'tilawah') AND t.offs % 3 = 0 THEN 'munfarid'
      WHEN s.nis = 'UA-2026-004' THEN 'berjamaah'

      -- Siti Khadijah: disiplin dengan variasi udzur
      WHEN s.nis = 'UA-2026-005' AND t.offs = 1 AND i.kategori = 'wajib' THEN 'udzur'
      WHEN s.nis = 'UA-2026-005' AND i.urutan IN (6, 8) AND t.offs IN (0, 4) THEN 'munfarid'
      WHEN s.nis = 'UA-2026-005' AND i.urutan = 7 AND t.offs = 3 THEN 'terlambat'
      WHEN s.nis = 'UA-2026-005' THEN 'berjamaah'

      -- Zaidan Al-Farizi: perlu pendampingan ekstra Subuh & Dzikir
      WHEN s.nis = 'UA-2026-006' AND i.urutan = 1 AND t.offs IN (1, 3, 5) THEN 'terlambat'
      WHEN s.nis = 'UA-2026-006' AND i.urutan IN (6, 7) AND t.offs IN (0, 2, 4) THEN 'tidak'
      WHEN s.nis = 'UA-2026-006' AND i.urutan IN (2, 3, 4) AND t.offs % 2 = 1 THEN 'munfarid'
      ELSE 'berjamaah'
    END AS status,
    CASE
      WHEN i.urutan = 8 AND t.offs = 0 THEN 'Juz 30 · 2 halaman'
      WHEN i.urutan = 9 AND t.offs = 0 THEN 'Membantu merapikan musholla'
      WHEN i.urutan = 6 AND t.offs = 0 THEN '4 rakaat di aula TPQ'
      ELSE ''
    END AS catatan
  FROM santri_list s
  CROSS JOIN ibadah_list i
  CROSS JOIN tanggal_series t
)
INSERT INTO log_ibadah (santri_id, ibadah_id, tanggal, status, poin_diperoleh, dicatat_oleh, catatan)
SELECT
  m.santri_id,
  m.ibadah_id,
  m.tgl,
  m.status,
  CASE m.status
    WHEN 'berjamaah' THEN m.bobot_poin
    WHEN 'munfarid'  THEN ROUND(m.bobot_poin * 0.75)::int
    WHEN 'terlambat' THEN ROUND(m.bobot_poin * 0.40)::int
    ELSE 0
  END AS poin_diperoleh,
  (SELECT id FROM users WHERE username = 'ustadz'),
  m.catatan
FROM matrix m
ON CONFLICT (santri_id, ibadah_id, tanggal) DO UPDATE SET
  status = EXCLUDED.status,
  poin_diperoleh = EXCLUDED.poin_diperoleh,
  catatan = EXCLUDED.catatan;
