export type UserRole = 'admin' | 'guru' | 'kepsek' | 'ortu';
export type IbadahKategori = 'wajib' | 'sunnah' | 'tilawah' | 'adab';
export type IbadahStatus = 'berjamaah' | 'munfarid' | 'terlambat' | 'udzur' | 'tidak';

export interface User {
  id: number;
  username: string;
  nama_lengkap: string;
  role: UserRole;
  created_at: string;
}

export interface Santri {
  id: number;
  nis: string;
  nama_lengkap: string;
  kelas_kamar: string;
  nama_wali: string;
  no_wa_wali: string;
  wali_user_id: number | null;
  created_at: string;
}

export interface MasterIbadah {
  id: number;
  nama_ibadah: string;
  kategori: IbadahKategori;
  bobot_poin: number;
  urutan: number;
  created_at: string;
}

export interface LogIbadah {
  id: number;
  santri_id: number;
  ibadah_id: number;
  tanggal: string;
  status: IbadahStatus;
  poin_diperoleh: number;
  dicatat_oleh: number | null;
  catatan: string;
  created_at: string;
  updated_at: string;
}

export interface KategoriStat {
  kategori: IbadahKategori;
  total: number;
  berjamaah: number;
  munfarid: number;
  terlambat: number;
  udzur: number;
  tidak: number;
  persentase: number;
  persen_berjamaah: number;
}

export interface DailyStat {
  tanggal: string;
  poin: number;
  total_log: number;
  berjamaah: number;
  persen_wajib: number;
}

export interface SantriRanking {
  santri_id: number;
  nis: string;
  nama_lengkap: string;
  kelas_kamar: string;
  nama_wali: string;
  no_wa_wali: string;
  total_poin: number;
  konsistensi: number;
  persen_wajib: number;
  wajib_berjamaah: number;
  streak: number;
  berjamaah: number;
  munfarid: number;
  terlambat: number;
  udzur: number;
  tidak: number;
  tilawah_hari: number;
}

export interface StatsResponse {
  range: { start_date: string; end_date: string; days: number };
  overview: {
    total_santri: number;
    total_log: number;
    total_poin: number;
    rata_disiplin_wajib: number;
    persen_berjamaah_total: number;
    top_streak: number;
    top_santri_nama: string;
  };
  kategori: KategoriStat[];
  daily: DailyStat[];
  santri_ranking: SantriRanking[];
}

export type ActiveView = 'ringkasan' | 'checklist' | 'riwayat' | 'kelola';
