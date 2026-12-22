-- =====================================================================
-- Sistem Monitoring Ibadah Santri & Siswa TPQ / Pesantren Ulul Albab
-- Yayasan Adrikma Ulul Albab — Cileungsi, Bogor
-- Target Database: Neon Database (Serverless PostgreSQL)
-- Jalankan file ini pertama kali di Neon SQL Editor.
-- =====================================================================

-- 1. Tabel Pengguna (Admin, Guru/Pembina, Kepala Sekolah, Orang Tua)
CREATE TABLE IF NOT EXISTS users (
  id              SERIAL PRIMARY KEY,
  username        VARCHAR(60)  NOT NULL UNIQUE,
  password_hash   TEXT         NOT NULL,
  nama_lengkap    VARCHAR(120) NOT NULL,
  role            VARCHAR(16)  NOT NULL
                  CHECK (role IN ('admin', 'guru', 'kepsek', 'ortu')),
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. Tabel Santri & Siswa TPQ
CREATE TABLE IF NOT EXISTS santri (
  id              SERIAL PRIMARY KEY,
  nis             VARCHAR(30)  NOT NULL UNIQUE,
  nama_lengkap    VARCHAR(120) NOT NULL,
  kelas_kamar     VARCHAR(60)  NOT NULL,
  nama_wali       VARCHAR(120) NOT NULL,
  no_wa_wali      VARCHAR(24)  NOT NULL,
  wali_user_id    INTEGER      REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 3. Tabel Master Ibadah (dapat dikelola oleh Admin)
CREATE TABLE IF NOT EXISTS master_ibadah (
  id              SERIAL PRIMARY KEY,
  nama_ibadah     VARCHAR(100) NOT NULL UNIQUE,
  kategori        VARCHAR(16)  NOT NULL
                  CHECK (kategori IN ('wajib', 'sunnah', 'tilawah', 'adab')),
  bobot_poin      INTEGER      NOT NULL DEFAULT 10
                  CHECK (bobot_poin >= 1 AND bobot_poin <= 100),
  urutan          INTEGER      NOT NULL DEFAULT 1,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 4. Tabel Log Ibadah Harian (Mutaba'ah Yaumiyah)
CREATE TABLE IF NOT EXISTS log_ibadah (
  id              SERIAL PRIMARY KEY,
  santri_id       INTEGER      NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  ibadah_id       INTEGER      NOT NULL REFERENCES master_ibadah(id) ON DELETE CASCADE,
  tanggal         DATE         NOT NULL,
  status          VARCHAR(16)  NOT NULL
                  CHECK (status IN ('berjamaah', 'munfarid', 'terlambat', 'udzur', 'tidak')),
  poin_diperoleh  INTEGER      NOT NULL DEFAULT 0 CHECK (poin_diperoleh >= 0),
  dicatat_oleh    INTEGER      REFERENCES users(id) ON DELETE SET NULL,
  catatan         TEXT         DEFAULT '',
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_log_santri_ibadah_tanggal UNIQUE (santri_id, ibadah_id, tanggal)
);

-- =====================================================================
-- Indexes untuk performa query harian, mingguan, dan filter RBAC
-- =====================================================================
CREATE INDEX IF NOT EXISTS idx_santri_kelas       ON santri (kelas_kamar);
CREATE INDEX IF NOT EXISTS idx_santri_wali        ON santri (wali_user_id);
CREATE INDEX IF NOT EXISTS idx_master_kategori    ON master_ibadah (kategori, urutan);
CREATE INDEX IF NOT EXISTS idx_log_tanggal        ON log_ibadah (tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_log_santri_tanggal ON log_ibadah (santri_id, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_log_ibadah_id      ON log_ibadah (ibadah_id);

-- Trigger otomatis memperbarui updated_at saat log ibadah di-upsert
CREATE OR REPLACE FUNCTION set_log_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_log_ibadah_updated_at ON log_ibadah;
CREATE TRIGGER trg_log_ibadah_updated_at
  BEFORE UPDATE ON log_ibadah
  FOR EACH ROW
  EXECUTE FUNCTION set_log_updated_at();
