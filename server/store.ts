import fs from 'fs';
import path from 'path';
import { hashPassword } from './auth.ts';
import type {
  IbadahKategori,
  IbadahStatus,
  LogIbadahRecord,
  MasterIbadahRecord,
  SantriRecord,
  StoreSchema,
  UserRecord,
  UserRole,
} from './types.ts';

const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', 'ulul-albab-data')
  : path.resolve(process.cwd(), '.data');
const DATA_FILE = path.resolve(DATA_DIR, 'mutabaah-store.json');

export function formatLocalDate(date: Date): string {
  // Use Asia/Jakarta (WIB) offset so dates feel natural for Cileungsi - Bogor
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function getDateDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return formatLocalDate(d);
}

export function hitungPoinIbadah(status: IbadahStatus, bobotPoin: number): number {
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

function buildSeedStore(): StoreSchema {
  const nowIso = new Date().toISOString();
  const envAdminPassword = process.env.ADMIN_PASSWORD?.trim() || '';

  // Note: If ADMIN_PASSWORD is unset, adminClaimed stays false and the first-run setup UI
  // lets the user claim the admin password atomically (never seeding an unreachable password).
  const placeholderAdminHash = envAdminPassword ? hashPassword(envAdminPassword) : '';

  const users: UserRecord[] = [
    {
      id: 1,
      username: 'admin',
      password_hash: placeholderAdminHash,
      nama_lengkap: 'H. Ahmad Fauzi (Admin)',
      role: 'admin',
      created_at: nowIso,
    },
    {
      id: 2,
      username: 'ustadz',
      password_hash: placeholderAdminHash,
      nama_lengkap: 'Ustadz Salman Al-Farisi',
      role: 'guru',
      created_at: nowIso,
    },
    {
      id: 3,
      username: 'kepsek',
      password_hash: placeholderAdminHash,
      nama_lengkap: 'KH. Ridwan Kamiluddin',
      role: 'kepsek',
      created_at: nowIso,
    },
    {
      id: 4,
      username: 'ortu',
      password_hash: placeholderAdminHash,
      nama_lengkap: 'Ibu Siti Aminah',
      role: 'ortu',
      created_at: nowIso,
    },
  ];

  const santri: SantriRecord[] = [
    {
      id: 1,
      nis: 'UA-2026-001',
      nama_lengkap: 'Aisyah Putri Ramadhani',
      kelas_kamar: 'Tahfidz A',
      nama_wali: 'Ibu Siti Aminah',
      no_wa_wali: '6281234567801',
      wali_user_id: 4,
      created_at: nowIso,
    },
    {
      id: 2,
      nis: 'UA-2026-002',
      nama_lengkap: 'Muhammad Rizky Pratama',
      kelas_kamar: 'Asrama Putra 1',
      nama_wali: 'Bapak Hendra Wijaya',
      no_wa_wali: '6281234567802',
      wali_user_id: null,
      created_at: nowIso,
    },
    {
      id: 3,
      nis: 'UA-2026-003',
      nama_lengkap: 'Nabila Azzahra',
      kelas_kamar: 'Tahfidz A',
      nama_wali: 'Ibu Dewi Lestari',
      no_wa_wali: '6281234567803',
      wali_user_id: null,
      created_at: nowIso,
    },
    {
      id: 4,
      nis: 'UA-2026-004',
      nama_lengkap: 'Fajar Sidik Maulana',
      kelas_kamar: 'Asrama Putra 1',
      nama_wali: 'Bapak Agus Salim',
      no_wa_wali: '6281234567804',
      wali_user_id: null,
      created_at: nowIso,
    },
    {
      id: 5,
      nis: 'UA-2026-005',
      nama_lengkap: 'Siti Khadijah',
      kelas_kamar: "Iqro' 4",
      nama_wali: 'Ibu Nurul Hidayah',
      no_wa_wali: '6281234567805',
      wali_user_id: null,
      created_at: nowIso,
    },
    {
      id: 6,
      nis: 'UA-2026-006',
      nama_lengkap: 'Zaidan Al-Farizi',
      kelas_kamar: "Iqro' 4",
      nama_wali: 'Bapak Budi Santoso',
      no_wa_wali: '6281234567806',
      wali_user_id: null,
      created_at: nowIso,
    },
  ];

  const master_ibadah: MasterIbadahRecord[] = [
    { id: 1, nama_ibadah: 'Shalat Subuh', kategori: 'wajib', bobot_poin: 20, urutan: 1, created_at: nowIso },
    { id: 2, nama_ibadah: 'Shalat Dzuhur', kategori: 'wajib', bobot_poin: 15, urutan: 2, created_at: nowIso },
    { id: 3, nama_ibadah: 'Shalat Ashar', kategori: 'wajib', bobot_poin: 15, urutan: 3, created_at: nowIso },
    { id: 4, nama_ibadah: 'Shalat Maghrib', kategori: 'wajib', bobot_poin: 15, urutan: 4, created_at: nowIso },
    { id: 5, nama_ibadah: 'Shalat Isya', kategori: 'wajib', bobot_poin: 15, urutan: 5, created_at: nowIso },
    { id: 6, nama_ibadah: 'Shalat Dhuha', kategori: 'sunnah', bobot_poin: 12, urutan: 6, created_at: nowIso },
    { id: 7, nama_ibadah: 'Dzikir Pagi & Petang', kategori: 'sunnah', bobot_poin: 10, urutan: 7, created_at: nowIso },
    { id: 8, nama_ibadah: "Tilawah Al-Qur'an", kategori: 'tilawah', bobot_poin: 15, urutan: 8, created_at: nowIso },
    { id: 9, nama_ibadah: 'Berbakti / Adab Harian', kategori: 'adab', bobot_poin: 10, urutan: 9, created_at: nowIso },
  ];

  const log_ibadah: LogIbadahRecord[] = [];
  let logId = 1;

  for (let offs = 6; offs >= 0; offs--) {
    const tanggal = getDateDaysAgo(offs);
    for (const s of santri) {
      for (const m of master_ibadah) {
        let status: IbadahStatus = 'berjamaah';

        if (s.nis === 'UA-2026-001') {
          status = (m.urutan + offs) % 11 === 0 ? 'munfarid' : 'berjamaah';
        } else if (s.nis === 'UA-2026-003') {
          if (m.kategori === 'wajib' && offs === 3 && m.urutan === 2) status = 'munfarid';
          else if (m.urutan === 6 && (offs === 2 || offs === 5)) status = 'munfarid';
          else status = 'berjamaah';
        } else if (s.nis === 'UA-2026-002') {
          if (m.urutan === 1 && (offs === 1 || offs === 4)) status = 'terlambat';
          else if ([2, 3, 6].includes(m.urutan) && offs % 2 === 0) status = 'munfarid';
          else if (m.urutan === 7 && offs === 2) status = 'tidak';
          else status = 'berjamaah';
        } else if (s.nis === 'UA-2026-004') {
          if (m.urutan === 1 && offs === 2) status = 'tidak';
          else if ([1, 5].includes(m.urutan) && [0, 3, 5].includes(offs)) status = 'terlambat';
          else if ((m.kategori === 'sunnah' || m.kategori === 'tilawah') && offs % 3 === 0) status = 'munfarid';
          else status = 'berjamaah';
        } else if (s.nis === 'UA-2026-005') {
          if (offs === 1 && m.kategori === 'wajib') status = 'udzur';
          else if ([6, 8].includes(m.urutan) && [0, 4].includes(offs)) status = 'munfarid';
          else if (m.urutan === 7 && offs === 3) status = 'terlambat';
          else status = 'berjamaah';
        } else if (s.nis === 'UA-2026-006') {
          if (m.urutan === 1 && [1, 3, 5].includes(offs)) status = 'terlambat';
          else if ([6, 7].includes(m.urutan) && [0, 2, 4].includes(offs)) status = 'tidak';
          else if ([2, 3, 4].includes(m.urutan) && offs % 2 === 1) status = 'munfarid';
          else status = 'berjamaah';
        }

        let catatan = '';
        if (offs === 0 && m.urutan === 8) catatan = 'Juz 30 · 2 halaman';
        else if (offs === 0 && m.urutan === 9) catatan = 'Membantu merapikan musholla';
        else if (offs === 0 && m.urutan === 6 && status !== 'tidak') catatan = '4 rakaat di aula TPQ';

        log_ibadah.push({
          id: logId++,
          santri_id: s.id,
          ibadah_id: m.id,
          tanggal,
          status,
          poin_diperoleh: hitungPoinIbadah(status, m.bobot_poin),
          dicatat_oleh: 2,
          catatan,
          created_at: nowIso,
          updated_at: nowIso,
        });
      }
    }
  }

  return {
    adminClaimed: Boolean(envAdminPassword),
    users,
    santri,
    master_ibadah,
    log_ibadah,
    nextIds: {
      users: 5,
      santri: 7,
      master_ibadah: 10,
      log_ibadah: logId,
    },
  };
}

class DataStore {
  private data: StoreSchema;

  constructor() {
    this.data = this.load();
    this.syncEnvAdminOverride();
  }

  private load(): StoreSchema {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as StoreSchema;
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.santri)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh seed if persisted file is corrupted
    }
    const seeded = buildSeedStore();
    this.saveData(seeded);
    return seeded;
  }

  private syncEnvAdminOverride() {
    const envAdminPassword = process.env.ADMIN_PASSWORD?.trim();
    if (envAdminPassword) {
      const admin = this.data.users.find((u) => u.username === 'admin');
      if (admin) {
        admin.password_hash = hashPassword(envAdminPassword);
        this.data.adminClaimed = true;
        this.save();
      }
    }
  }

  private saveData(target: StoreSchema) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const resolved = path.resolve(DATA_FILE);
      if (!resolved.startsWith(DATA_DIR + path.sep)) return;
      const tmp = path.resolve(DATA_DIR, `tmp-${process.pid}-${Date.now()}.json`);
      fs.writeFileSync(tmp, JSON.stringify(target, null, 2), 'utf8');
      fs.renameSync(tmp, resolved);
    } catch {
      // Keep running in memory if filesystem is read-only
    }
  }

  private save() {
    this.saveData(this.data);
  }

  isSetupRequired(): boolean {
    if (process.env.ADMIN_PASSWORD?.trim()) return false;
    return !this.data.adminClaimed;
  }

  claimInitialAdmin(password: string, namaLengkap?: string): UserRecord {
    if (!this.isSetupRequired()) {
      throw new Error('Akun admin sudah dikonfigurasi sebelumnya.');
    }
    const hash = hashPassword(password);
    // Set the same initial password for the seeded accounts so the school admin can test or change them later
    for (const u of this.data.users) {
      if (!u.password_hash) {
        u.password_hash = hashPassword(password);
      }
    }
    const admin = this.data.users.find((u) => u.username === 'admin');
    if (admin) {
      admin.password_hash = hash;
      if (namaLengkap && namaLengkap.trim()) {
        admin.nama_lengkap = namaLengkap.trim();
      }
      this.data.adminClaimed = true;
      this.save();
      return admin;
    }
    const created: UserRecord = {
      id: this.data.nextIds.users++,
      username: 'admin',
      password_hash: hash,
      nama_lengkap: namaLengkap?.trim() || 'Admin Ulul Albab',
      role: 'admin',
      created_at: new Date().toISOString(),
    };
    this.data.users.push(created);
    this.data.adminClaimed = true;
    this.save();
    return created;
  }

  // Users
  listUsers(): UserRecord[] {
    return [...this.data.users].sort((a, b) => a.id - b.id);
  }

  getUserById(id: number): UserRecord | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  getUserByUsername(username: string): UserRecord | undefined {
    const normalized = username.trim().toLowerCase();
    return this.data.users.find((u) => u.username.toLowerCase() === normalized);
  }

  createUser(input: { username: string; password: string; nama_lengkap: string; role: UserRole }): UserRecord {
    const normalized = input.username.trim().toLowerCase();
    if (this.getUserByUsername(normalized)) {
      throw new Error('Username sudah digunakan.');
    }
    const record: UserRecord = {
      id: this.data.nextIds.users++,
      username: normalized,
      password_hash: hashPassword(input.password),
      nama_lengkap: input.nama_lengkap.trim(),
      role: input.role,
      created_at: new Date().toISOString(),
    };
    this.data.users.push(record);
    this.save();
    return record;
  }

  resetUserPassword(id: number, newPassword: string): boolean {
    const user = this.data.users.find((u) => u.id === id);
    if (!user) return false;
    user.password_hash = hashPassword(newPassword);
    this.save();
    return true;
  }

  deleteUser(id: number): boolean {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    this.data.users.splice(idx, 1);
    for (const s of this.data.santri) {
      if (s.wali_user_id === id) s.wali_user_id = null;
    }
    this.save();
    return true;
  }

  // Santri
  listSantri(filter?: { kelas?: string; waliUserId?: number }): SantriRecord[] {
    let items = [...this.data.santri];
    if (filter?.kelas && filter.kelas !== 'semua') {
      items = items.filter((s) => s.kelas_kamar === filter.kelas);
    }
    if (typeof filter?.waliUserId === 'number') {
      items = items.filter((s) => s.wali_user_id === filter.waliUserId);
    }
    return items.sort((a, b) => a.nis.localeCompare(b.nis));
  }

  getSantriById(id: number): SantriRecord | undefined {
    return this.data.santri.find((s) => s.id === id);
  }

  createSantri(input: {
    nis: string;
    nama_lengkap: string;
    kelas_kamar: string;
    nama_wali: string;
    no_wa_wali: string;
    wali_user_id: number | null;
  }): SantriRecord {
    const nisClean = input.nis.trim();
    if (this.data.santri.some((s) => s.nis.toLowerCase() === nisClean.toLowerCase())) {
      throw new Error('NIS sudah terdaftar.');
    }
    const record: SantriRecord = {
      id: this.data.nextIds.santri++,
      nis: nisClean,
      nama_lengkap: input.nama_lengkap.trim(),
      kelas_kamar: input.kelas_kamar.trim(),
      nama_wali: input.nama_wali.trim(),
      no_wa_wali: input.no_wa_wali.replace(/\D/g, ''),
      wali_user_id: input.wali_user_id,
      created_at: new Date().toISOString(),
    };
    this.data.santri.push(record);
    this.save();
    return record;
  }

  updateSantri(
    id: number,
    input: Partial<Omit<SantriRecord, 'id' | 'created_at'>>
  ): SantriRecord | null {
    const s = this.data.santri.find((x) => x.id === id);
    if (!s) return null;
    if (input.nis && input.nis.trim().toLowerCase() !== s.nis.toLowerCase()) {
      if (this.data.santri.some((x) => x.id !== id && x.nis.toLowerCase() === input.nis!.trim().toLowerCase())) {
        throw new Error('NIS sudah terdaftar.');
      }
      s.nis = input.nis.trim();
    }
    if (input.nama_lengkap !== undefined) s.nama_lengkap = input.nama_lengkap.trim();
    if (input.kelas_kamar !== undefined) s.kelas_kamar = input.kelas_kamar.trim();
    if (input.nama_wali !== undefined) s.nama_wali = input.nama_wali.trim();
    if (input.no_wa_wali !== undefined) s.no_wa_wali = input.no_wa_wali.replace(/\D/g, '');
    if (input.wali_user_id !== undefined) s.wali_user_id = input.wali_user_id;
    this.save();
    return s;
  }

  deleteSantri(id: number): boolean {
    const idx = this.data.santri.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    this.data.santri.splice(idx, 1);
    this.data.log_ibadah = this.data.log_ibadah.filter((l) => l.santri_id !== id);
    this.save();
    return true;
  }

  // Master Ibadah
  listMasterIbadah(): MasterIbadahRecord[] {
    return [...this.data.master_ibadah].sort((a, b) => a.urutan - b.urutan || a.id - b.id);
  }

  getMasterIbadahById(id: number): MasterIbadahRecord | undefined {
    return this.data.master_ibadah.find((m) => m.id === id);
  }

  createMasterIbadah(input: {
    nama_ibadah: string;
    kategori: IbadahKategori;
    bobot_poin: number;
    urutan?: number;
  }): MasterIbadahRecord {
    const cleanName = input.nama_ibadah.trim();
    if (this.data.master_ibadah.some((m) => m.nama_ibadah.toLowerCase() === cleanName.toLowerCase())) {
      throw new Error('Nama ibadah sudah ada.');
    }
    const maxUrutan = this.data.master_ibadah.reduce((acc, m) => Math.max(acc, m.urutan), 0);
    const record: MasterIbadahRecord = {
      id: this.data.nextIds.master_ibadah++,
      nama_ibadah: cleanName,
      kategori: input.kategori,
      bobot_poin: input.bobot_poin,
      urutan: input.urutan ?? maxUrutan + 1,
      created_at: new Date().toISOString(),
    };
    this.data.master_ibadah.push(record);
    this.save();
    return record;
  }

  updateMasterIbadah(
    id: number,
    input: Partial<Pick<MasterIbadahRecord, 'nama_ibadah' | 'kategori' | 'bobot_poin' | 'urutan'>>
  ): MasterIbadahRecord | null {
    const m = this.data.master_ibadah.find((x) => x.id === id);
    if (!m) return null;
    if (input.nama_ibadah !== undefined) {
      const clean = input.nama_ibadah.trim();
      if (
        this.data.master_ibadah.some(
          (x) => x.id !== id && x.nama_ibadah.toLowerCase() === clean.toLowerCase()
        )
      ) {
        throw new Error('Nama ibadah sudah ada.');
      }
      m.nama_ibadah = clean;
    }
    if (input.kategori !== undefined) m.kategori = input.kategori;
    if (input.bobot_poin !== undefined) {
      m.bobot_poin = input.bobot_poin;
      // Recalculate existing log points if bobot changed
      for (const l of this.data.log_ibadah) {
        if (l.ibadah_id === id) {
          l.poin_diperoleh = hitungPoinIbadah(l.status, m.bobot_poin);
        }
      }
    }
    if (input.urutan !== undefined) m.urutan = input.urutan;
    this.save();
    return m;
  }

  deleteMasterIbadah(id: number): boolean {
    const idx = this.data.master_ibadah.findIndex((m) => m.id === id);
    if (idx === -1) return false;
    this.data.master_ibadah.splice(idx, 1);
    this.data.log_ibadah = this.data.log_ibadah.filter((l) => l.ibadah_id !== id);
    this.save();
    return true;
  }

  // Log Ibadah
  listLogs(filter: {
    santriId?: number;
    allowedSantriIds?: number[];
    tanggal?: string;
    startDate?: string;
    endDate?: string;
  }): LogIbadahRecord[] {
    let items = this.data.log_ibadah;
    if (filter.allowedSantriIds) {
      const allowed = new Set(filter.allowedSantriIds);
      items = items.filter((l) => allowed.has(l.santri_id));
    }
    if (typeof filter.santriId === 'number') {
      items = items.filter((l) => l.santri_id === filter.santriId);
    }
    if (filter.tanggal) {
      items = items.filter((l) => l.tanggal === filter.tanggal);
    }
    if (filter.startDate) {
      items = items.filter((l) => l.tanggal >= filter.startDate!);
    }
    if (filter.endDate) {
      items = items.filter((l) => l.tanggal <= filter.endDate!);
    }
    return [...items].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.ibadah_id - b.ibadah_id);
  }

  upsertLog(input: {
    santri_id: number;
    ibadah_id: number;
    tanggal: string;
    status: IbadahStatus;
    dicatat_oleh: number | null;
    catatan?: string;
  }): LogIbadahRecord {
    const master = this.getMasterIbadahById(input.ibadah_id);
    if (!master) {
      throw new Error('Item ibadah tidak ditemukan.');
    }
    if (!this.getSantriById(input.santri_id)) {
      throw new Error('Data santri tidak ditemukan.');
    }
    const poin = hitungPoinIbadah(input.status, master.bobot_poin);
    const nowIso = new Date().toISOString();
    const existing = this.data.log_ibadah.find(
      (l) =>
        l.santri_id === input.santri_id &&
        l.ibadah_id === input.ibadah_id &&
        l.tanggal === input.tanggal
    );
    if (existing) {
      existing.status = input.status;
      existing.poin_diperoleh = poin;
      existing.dicatat_oleh = input.dicatat_oleh;
      if (input.catatan !== undefined) existing.catatan = input.catatan.trim().slice(0, 280);
      existing.updated_at = nowIso;
      this.save();
      return existing;
    }
    const record: LogIbadahRecord = {
      id: this.data.nextIds.log_ibadah++,
      santri_id: input.santri_id,
      ibadah_id: input.ibadah_id,
      tanggal: input.tanggal,
      status: input.status,
      poin_diperoleh: poin,
      dicatat_oleh: input.dicatat_oleh,
      catatan: (input.catatan || '').trim().slice(0, 280),
      created_at: nowIso,
      updated_at: nowIso,
    };
    this.data.log_ibadah.push(record);
    this.save();
    return record;
  }

  deleteLog(id: number): boolean {
    const idx = this.data.log_ibadah.findIndex((l) => l.id === id);
    if (idx === -1) return false;
    this.data.log_ibadah.splice(idx, 1);
    this.save();
    return true;
  }
}

export const store = new DataStore();
