export type UserRole = 'admin' | 'guru' | 'kepsek' | 'ortu';

export type IbadahKategori = 'wajib' | 'sunnah' | 'tilawah' | 'adab';

export type IbadahStatus = 'berjamaah' | 'munfarid' | 'terlambat' | 'udzur' | 'tidak';

export interface UserRecord {
  id: number;
  username: string;
  password_hash: string;
  nama_lengkap: string;
  role: UserRole;
  created_at: string;
}

export interface PublicUser {
  id: number;
  username: string;
  nama_lengkap: string;
  role: UserRole;
  created_at: string;
}

export interface SantriRecord {
  id: number;
  nis: string;
  nama_lengkap: string;
  kelas_kamar: string;
  nama_wali: string;
  no_wa_wali: string;
  wali_user_id: number | null;
  created_at: string;
}

export interface MasterIbadahRecord {
  id: number;
  nama_ibadah: string;
  kategori: IbadahKategori;
  bobot_poin: number;
  urutan: number;
  created_at: string;
}

export interface LogIbadahRecord {
  id: number;
  santri_id: number;
  ibadah_id: number;
  tanggal: string; // YYYY-MM-DD
  status: IbadahStatus;
  poin_diperoleh: number;
  dicatat_oleh: number | null;
  catatan: string;
  created_at: string;
  updated_at: string;
}

export interface StoreSchema {
  adminClaimed: boolean;
  users: UserRecord[];
  santri: SantriRecord[];
  master_ibadah: MasterIbadahRecord[];
  log_ibadah: LogIbadahRecord[];
  nextIds: {
    users: number;
    santri: number;
    master_ibadah: number;
    log_ibadah: number;
  };
}
