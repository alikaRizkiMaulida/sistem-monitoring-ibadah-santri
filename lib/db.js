/**
 * Neon Serverless PostgreSQL Connection Layer
 * Digunakan saat deploy ke Vercel / Node.js dengan environment variable DATABASE_URL.
 *
 * Instalasi driver di project Neon/Vercel:
 *   npm install @neondatabase/serverless
 *
 * Keamanan:
 * - DATABASE_URL HANYA boleh dibaca di sisi server (jangan pernah gunakan prefix VITE_ atau NEXT_PUBLIC_).
 * - Selalu gunakan tagged template literal `sql` untuk parameterized query anti SQL Injection.
 */
import { neon } from '@neondatabase/serverless';

export function getSql() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL belum dikonfigurasi. Tambahkan connection string Neon PostgreSQL ke Environment Variables.'
    );
  }
  return neon(databaseUrl);
}

/**
 * Hitung poin ibadah berdasarkan status dan bobot_poin master_ibadah.
 * @param {'berjamaah'|'munfarid'|'terlambat'|'udzur'|'tidak'} status
 * @param {number} bobotPoin
 * @returns {number}
 */
export function hitungPoinIbadah(status, bobotPoin) {
  const bobot = Number(bobotPoin) || 0;
  switch (status) {
    case 'berjamaah':
      return bobot;
    case 'munfarid':
      return Math.round(bobot * 0.75);
    case 'terlambat':
      return Math.round(bobot * 0.4);
    default:
      return 0;
  }
}

/**
 * Contoh upsert parameterized query untuk Vercel Serverless API Route (/api/ibadah/log):
 *
 *   const sql = getSql();
 *   const [master] = await sql`SELECT bobot_poin FROM master_ibadah WHERE id = ${ibadahId}`;
 *   const poin = hitungPoinIbadah(status, master.bobot_poin);
 *   const [row] = await sql`
 *     INSERT INTO log_ibadah (santri_id, ibadah_id, tanggal, status, poin_diperoleh, dicatat_oleh, catatan)
 *     VALUES (${santriId}, ${ibadahId}, ${tanggal}, ${status}, ${poin}, ${userId}, ${catatan})
 *     ON CONFLICT (santri_id, ibadah_id, tanggal)
 *     DO UPDATE SET
 *       status = EXCLUDED.status,
 *       poin_diperoleh = EXCLUDED.poin_diperoleh,
 *       dicatat_oleh = EXCLUDED.dicatat_oleh,
 *       catatan = EXCLUDED.catatan
 *     RETURNING *;
 *   `;
 */
