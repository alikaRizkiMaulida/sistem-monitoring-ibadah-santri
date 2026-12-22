import { Router, type Response } from 'express';
import {
  createAuthMiddleware,
  signSessionToken,
  toPublicUser,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import { getDateDaysAgo, store } from './store.ts';
import type { IbadahKategori, IbadahStatus, UserRole } from './types.ts';

const VALID_ROLES = new Set<UserRole>(['admin', 'guru', 'kepsek', 'ortu']);
const VALID_KATEGORI = new Set<IbadahKategori>(['wajib', 'sunnah', 'tilawah', 'adab']);
const VALID_STATUS = new Set<IbadahStatus>(['berjamaah', 'munfarid', 'terlambat', 'udzur', 'tidak']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parsePositiveInt(val: unknown): number | null {
  const n = Number(val);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

function csvCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function isPositiveStatus(status: IbadahStatus): boolean {
  return status === 'berjamaah' || status === 'munfarid' || status === 'terlambat' || status === 'udzur';
}

export function buildApiRouter() {
  const router = Router();
  const { requireAuth, requireRole } = createAuthMiddleware((id) => store.getUserById(id));

  // ==================== HEALTH CHECK ====================

  router.get('/health', (_req, res: Response) => {
    res.json({ ok: true, service: "Mutaba'ah Ulul Albab API" });
  });

  // ==================== AUTH & FIRST-RUN SETUP ====================

  router.get('/auth/setup-status', (_req, res: Response) => {
    res.json({ needsSetup: store.isSetupRequired() });
  });

  router.post('/auth/setup', (req, res: Response) => {
    if (!store.isSetupRequired()) {
      res.status(409).json({ error: 'Pengaturan awal admin sudah selesai dilakukan.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const namaLengkap = typeof req.body?.nama_lengkap === 'string' ? req.body.nama_lengkap : '';
    if (password.length < 6) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }
    try {
      const admin = store.claimInitialAdmin(password, namaLengkap);
      const publicUser = toPublicUser(admin);
      const token = signSessionToken(publicUser);
      res.status(201).json({ token, user: publicUser });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menyiapkan akun admin.' });
    }
  });

  router.post('/auth/login', (req, res: Response) => {
    if (store.isSetupRequired()) {
      res.status(409).json({
        error: 'Akun admin belum dikonfigurasi. Lengkapi pengaturan awal terlebih dahulu.',
        needsSetup: true,
      });
      return;
    }
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }
    const user = store.getUserByUsername(username);
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Username atau password tidak sesuai.' });
      return;
    }
    const publicUser = toPublicUser(user);
    const token = signSessionToken(publicUser);
    res.json({ token, user: publicUser });
  });

  router.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  // ==================== USERS (Admin Only) ====================

  router.get('/users', requireAuth, requireRole('admin'), (_req, res: Response) => {
    res.json({ users: store.listUsers().map(toPublicUser) });
  });

  router.post('/users', requireAuth, requireRole('admin'), (req, res: Response) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const nama_lengkap = typeof req.body?.nama_lengkap === 'string' ? req.body.nama_lengkap.trim() : '';
    const role = req.body?.role as UserRole;

    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
      res.status(400).json({ error: 'Username harus 3–40 karakter (huruf, angka, titik, atau strip).' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }
    if (!nama_lengkap || nama_lengkap.length > 120) {
      res.status(400).json({ error: 'Nama lengkap wajib diisi (maks. 120 karakter).' });
      return;
    }
    if (!VALID_ROLES.has(role)) {
      res.status(400).json({ error: 'Peran pengguna tidak valid.' });
      return;
    }
    try {
      const created = store.createUser({ username, password, nama_lengkap, role });
      res.status(201).json({ user: toPublicUser(created) });
    } catch (err) {
      res.status(409).json({ error: err instanceof Error ? err.message : 'Gagal membuat akun.' });
    }
  });

  router.delete('/users/:id', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID pengguna tidak valid.' });
      return;
    }
    if (req.user?.id === id) {
      res.status(400).json({ error: 'Anda tidak dapat menghapus akun Anda sendiri.' });
      return;
    }
    const ok = store.deleteUser(id);
    if (!ok) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true });
  });

  // ==================== SANTRI ====================

  router.get('/santri', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const kelas = typeof req.query.kelas === 'string' ? req.query.kelas : undefined;
    const isOrtu = req.user!.role === 'ortu';
    const items = store.listSantri({
      kelas,
      waliUserId: isOrtu ? req.user!.id : undefined,
    });
    res.json({ santri: items });
  });

  router.post('/santri', requireAuth, requireRole('admin'), (req, res: Response) => {
    const nis = typeof req.body?.nis === 'string' ? req.body.nis.trim() : '';
    const nama_lengkap = typeof req.body?.nama_lengkap === 'string' ? req.body.nama_lengkap.trim() : '';
    const kelas_kamar = typeof req.body?.kelas_kamar === 'string' ? req.body.kelas_kamar.trim() : '';
    const nama_wali = typeof req.body?.nama_wali === 'string' ? req.body.nama_wali.trim() : '';
    const no_wa_wali = typeof req.body?.no_wa_wali === 'string' ? req.body.no_wa_wali.trim() : '';
    const wali_user_id =
      req.body?.wali_user_id === null || req.body?.wali_user_id === '' || req.body?.wali_user_id === undefined
        ? null
        : parsePositiveInt(req.body.wali_user_id);

    if (!nis || !nama_lengkap || !kelas_kamar || !nama_wali) {
      res.status(400).json({ error: 'NIS, nama santri, kelas/kamar, dan nama wali wajib diisi.' });
      return;
    }
    if (wali_user_id !== null && !store.getUserById(wali_user_id)) {
      res.status(400).json({ error: 'Akun wali yang dipilih tidak ditemukan.' });
      return;
    }
    try {
      const created = store.createSantri({
        nis,
        nama_lengkap,
        kelas_kamar,
        nama_wali,
        no_wa_wali,
        wali_user_id,
      });
      res.status(201).json({ santri: created });
    } catch (err) {
      res.status(409).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan santri.' });
    }
  });

  router.put('/santri/:id', requireAuth, requireRole('admin'), (req, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID santri tidak valid.' });
      return;
    }
    const patch: Record<string, unknown> = {};
    for (const key of ['nis', 'nama_lengkap', 'kelas_kamar', 'nama_wali', 'no_wa_wali']) {
      if (typeof req.body?.[key] === 'string') patch[key] = req.body[key];
    }
    if ('wali_user_id' in (req.body || {})) {
      const val = req.body.wali_user_id;
      patch.wali_user_id = val === null || val === '' ? null : parsePositiveInt(val);
    }
    try {
      const updated = store.updateSantri(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'Santri tidak ditemukan.' });
        return;
      }
      res.json({ santri: updated });
    } catch (err) {
      res.status(409).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui santri.' });
    }
  });

  router.delete('/santri/:id', requireAuth, requireRole('admin'), (req, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID santri tidak valid.' });
      return;
    }
    const ok = store.deleteSantri(id);
    if (!ok) {
      res.status(404).json({ error: 'Santri tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true });
  });

  // ==================== MASTER IBADAH ====================

  router.get('/ibadah/master', requireAuth, (_req, res: Response) => {
    res.json({ master: store.listMasterIbadah() });
  });

  router.post('/ibadah/master', requireAuth, requireRole('admin'), (req, res: Response) => {
    const nama_ibadah = typeof req.body?.nama_ibadah === 'string' ? req.body.nama_ibadah.trim() : '';
    const kategori = req.body?.kategori as IbadahKategori;
    const bobot_poin = parsePositiveInt(req.body?.bobot_poin);
    const urutan = req.body?.urutan ? parsePositiveInt(req.body.urutan) ?? undefined : undefined;

    if (!nama_ibadah || nama_ibadah.length > 100) {
      res.status(400).json({ error: 'Nama ibadah wajib diisi (maks. 100 karakter).' });
      return;
    }
    if (!VALID_KATEGORI.has(kategori)) {
      res.status(400).json({ error: 'Kategori ibadah tidak valid.' });
      return;
    }
    if (!bobot_poin || bobot_poin > 100) {
      res.status(400).json({ error: 'Bobot poin harus di antara 1 sampai 100.' });
      return;
    }
    try {
      const created = store.createMasterIbadah({ nama_ibadah, kategori, bobot_poin, urutan });
      res.status(201).json({ item: created });
    } catch (err) {
      res.status(409).json({ error: err instanceof Error ? err.message : 'Gagal menambah ibadah.' });
    }
  });

  router.put('/ibadah/master/:id', requireAuth, requireRole('admin'), (req, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID ibadah tidak valid.' });
      return;
    }
    const patch: {
      nama_ibadah?: string;
      kategori?: IbadahKategori;
      bobot_poin?: number;
      urutan?: number;
    } = {};
    if (typeof req.body?.nama_ibadah === 'string') patch.nama_ibadah = req.body.nama_ibadah;
    if (req.body?.kategori !== undefined) {
      if (!VALID_KATEGORI.has(req.body.kategori)) {
        res.status(400).json({ error: 'Kategori ibadah tidak valid.' });
        return;
      }
      patch.kategori = req.body.kategori;
    }
    if (req.body?.bobot_poin !== undefined) {
      const bobot = parsePositiveInt(req.body.bobot_poin);
      if (!bobot || bobot > 100) {
        res.status(400).json({ error: 'Bobot poin harus 1–100.' });
        return;
      }
      patch.bobot_poin = bobot;
    }
    if (req.body?.urutan !== undefined) {
      const u = parsePositiveInt(req.body.urutan);
      if (u) patch.urutan = u;
    }
    try {
      const updated = store.updateMasterIbadah(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'Item ibadah tidak ditemukan.' });
        return;
      }
      res.json({ item: updated });
    } catch (err) {
      res.status(409).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui ibadah.' });
    }
  });

  router.delete('/ibadah/master/:id', requireAuth, requireRole('admin'), (req, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID ibadah tidak valid.' });
      return;
    }
    const ok = store.deleteMasterIbadah(id);
    if (!ok) {
      res.status(404).json({ error: 'Item ibadah tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true });
  });

  // ==================== LOG IBADAH ====================

  router.get('/ibadah/log', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const santriIdRaw = req.query.santri_id;
    const tanggal = typeof req.query.tanggal === 'string' && DATE_RE.test(req.query.tanggal) ? req.query.tanggal : undefined;
    const startDate =
      typeof req.query.start_date === 'string' && DATE_RE.test(req.query.start_date)
        ? req.query.start_date
        : undefined;
    const endDate =
      typeof req.query.end_date === 'string' && DATE_RE.test(req.query.end_date)
        ? req.query.end_date
        : undefined;

    let santriId: number | undefined;
    if (typeof santriIdRaw === 'string' && santriIdRaw.trim() !== '') {
      const parsed = parsePositiveInt(santriIdRaw);
      if (!parsed) {
        res.status(400).json({ error: 'santri_id tidak valid.' });
        return;
      }
      santriId = parsed;
    }

    let allowedSantriIds: number[] | undefined;
    if (req.user!.role === 'ortu') {
      allowedSantriIds = store.listSantri({ waliUserId: req.user!.id }).map((s) => s.id);
      if (santriId !== undefined && !allowedSantriIds.includes(santriId)) {
        res.status(403).json({ error: 'Anda hanya dapat mengakses data ibadah anak Anda sendiri.' });
        return;
      }
    }

    const logs = store.listLogs({ santriId, allowedSantriIds, tanggal, startDate, endDate });
    res.json({ logs });
  });

  router.post(
    '/ibadah/log',
    requireAuth,
    requireRole('admin', 'guru', 'ortu'),
    (req: AuthenticatedRequest, res: Response) => {
      const santri_id = parsePositiveInt(req.body?.santri_id);
      const ibadah_id = parsePositiveInt(req.body?.ibadah_id);
      const tanggal = typeof req.body?.tanggal === 'string' ? req.body.tanggal : '';
      const status = req.body?.status as IbadahStatus;
      const catatan = typeof req.body?.catatan === 'string' ? req.body.catatan : undefined;

      if (!santri_id || !ibadah_id) {
        res.status(400).json({ error: 'santri_id dan ibadah_id wajib valid.' });
        return;
      }
      if (!DATE_RE.test(tanggal)) {
        res.status(400).json({ error: 'Format tanggal harus YYYY-MM-DD.' });
        return;
      }
      if (!VALID_STATUS.has(status)) {
        res.status(400).json({ error: 'Status ibadah tidak valid.' });
        return;
      }
      if (req.user!.role === 'ortu') {
        const santri = store.getSantriById(santri_id);
        if (!santri || santri.wali_user_id !== req.user!.id) {
          res.status(403).json({ error: 'Orang tua hanya dapat mengisi ibadah anak sendiri.' });
          return;
        }
      }
      try {
        const log = store.upsertLog({
          santri_id,
          ibadah_id,
          tanggal,
          status,
          dicatat_oleh: req.user!.id,
          catatan,
        });
        res.status(200).json({ log });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan catatan ibadah.' });
      }
    }
  );

  router.post(
    '/ibadah/log/bulk',
    requireAuth,
    requireRole('admin', 'guru', 'ortu'),
    (req: AuthenticatedRequest, res: Response) => {
      const santri_id = parsePositiveInt(req.body?.santri_id);
      const tanggal = typeof req.body?.tanggal === 'string' ? req.body.tanggal : '';
      const status = (req.body?.status as IbadahStatus) || 'berjamaah';
      const kategori = (req.body?.kategori as IbadahKategori) || 'wajib';

      if (!santri_id || !DATE_RE.test(tanggal) || !VALID_STATUS.has(status) || !VALID_KATEGORI.has(kategori)) {
        res.status(400).json({ error: 'Parameter bulk checklist tidak valid.' });
        return;
      }
      if (req.user!.role === 'ortu') {
        const santri = store.getSantriById(santri_id);
        if (!santri || santri.wali_user_id !== req.user!.id) {
          res.status(403).json({ error: 'Orang tua hanya dapat mengisi ibadah anak sendiri.' });
          return;
        }
      }
      const targets = store.listMasterIbadah().filter((m) => m.kategori === kategori);
      const logs = targets.map((m) =>
        store.upsertLog({
          santri_id,
          ibadah_id: m.id,
          tanggal,
          status,
          dicatat_oleh: req.user!.id,
        })
      );
      res.json({ logs, count: logs.length });
    }
  );

  router.delete('/ibadah/log/:id', requireAuth, requireRole('admin'), (req, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID log tidak valid.' });
      return;
    }
    const ok = store.deleteLog(id);
    if (!ok) {
      res.status(404).json({ error: 'Log ibadah tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true });
  });

  // ==================== STATS & STREAK ====================

  router.get('/stats', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const daysRaw = parsePositiveInt(req.query.days);
    const days = daysRaw && daysRaw <= 60 ? daysRaw : 7;
    const isOrtu = req.user!.role === 'ortu';
    const kelas = typeof req.query.kelas === 'string' ? req.query.kelas : undefined;
    const santriIdRaw = typeof req.query.santri_id === 'string' ? parsePositiveInt(req.query.santri_id) : null;

    const visibleSantri = store.listSantri({
      kelas: isOrtu ? undefined : kelas,
      waliUserId: isOrtu ? req.user!.id : undefined,
    });

    if (santriIdRaw && isOrtu && !visibleSantri.some((s) => s.id === santriIdRaw)) {
      res.status(403).json({ error: 'Akses ke statistik santri lain tidak diizinkan.' });
      return;
    }

    const scopedSantri = santriIdRaw
      ? visibleSantri.filter((s) => s.id === santriIdRaw)
      : visibleSantri;

    const masterList = store.listMasterIbadah();
    const wajibIds = new Set(masterList.filter((m) => m.kategori === 'wajib').map((m) => m.id));
    const masterById = new Map(masterList.map((m) => [m.id, m]));

    const dateList: string[] = [];
    for (let i = days - 1; i >= 0; i--) {
      dateList.push(getDateDaysAgo(i));
    }
    const startDate = dateList[0];
    const endDate = dateList[dateList.length - 1];

    const logs = store.listLogs({
      allowedSantriIds: scopedSantri.map((s) => s.id),
      startDate,
      endDate,
    });

    // Category summary
    const kategoriOrder: IbadahKategori[] = ['wajib', 'sunnah', 'tilawah', 'adab'];
    const kategoriStats = kategoriOrder.map((kat) => {
      const katMasterIds = new Set(masterList.filter((m) => m.kategori === kat).map((m) => m.id));
      const katLogs = logs.filter((l) => katMasterIds.has(l.ibadah_id));
      const berjamaah = katLogs.filter((l) => l.status === 'berjamaah').length;
      const munfarid = katLogs.filter((l) => l.status === 'munfarid').length;
      const terlambat = katLogs.filter((l) => l.status === 'terlambat').length;
      const udzur = katLogs.filter((l) => l.status === 'udzur').length;
      const tidak = katLogs.filter((l) => l.status === 'tidak').length;
      const total = katLogs.length;
      const expectedTotal = Math.max(total, scopedSantri.length * katMasterIds.size * dateList.length);
      const aktif = berjamaah + munfarid + terlambat + udzur;
      const persentase = expectedTotal > 0 ? Math.round((aktif / expectedTotal) * 100) : 0;
      const persenBerjamaah = expectedTotal > 0 ? Math.round((berjamaah / expectedTotal) * 100) : 0;
      return {
        kategori: kat,
        total,
        berjamaah,
        munfarid,
        terlambat,
        udzur,
        tidak,
        persentase,
        persen_berjamaah: persenBerjamaah,
      };
    });

    // Daily trend
    const dailyStats = dateList.map((tgl) => {
      const dayLogs = logs.filter((l) => l.tanggal === tgl);
      const wajibDay = dayLogs.filter((l) => wajibIds.has(l.ibadah_id));
      const expectedWajib = scopedSantri.length * wajibIds.size;
      const wajibPositif = wajibDay.filter((l) => isPositiveStatus(l.status)).length;
      const berjamaahCount = dayLogs.filter((l) => l.status === 'berjamaah').length;
      const poinTotal = dayLogs.reduce((acc, l) => acc + l.poin_diperoleh, 0);
      return {
        tanggal: tgl,
        poin: poinTotal,
        total_log: dayLogs.length,
        berjamaah: berjamaahCount,
        persen_wajib: expectedWajib > 0 ? Math.round((wajibPositif / expectedWajib) * 100) : 0,
      };
    });

    // Per-santri streak & leaderboard
    const allLogsForSantri = store.listLogs({
      allowedSantriIds: scopedSantri.map((s) => s.id),
      startDate: getDateDaysAgo(29),
      endDate,
    });

    const santriSummary = scopedSantri.map((s) => {
      const sPeriodLogs = logs.filter((l) => l.santri_id === s.id);
      const sAllLogs = allLogsForSantri.filter((l) => l.santri_id === s.id);
      const totalPoin = sPeriodLogs.reduce((acc, l) => acc + l.poin_diperoleh, 0);
      const maxPoin =
        dateList.length * masterList.reduce((acc, m) => acc + m.bobot_poin, 0);
      const konsistensi = maxPoin > 0 ? Math.round((totalPoin / maxPoin) * 100) : 0;

      const wajibPeriod = sPeriodLogs.filter((l) => wajibIds.has(l.ibadah_id));
      const expectedWajib = dateList.length * wajibIds.size;
      const wajibBerjamaah = wajibPeriod.filter((l) => l.status === 'berjamaah').length;
      const wajibPositif = wajibPeriod.filter((l) => isPositiveStatus(l.status)).length;
      const persenWajib = expectedWajib > 0 ? Math.round((wajibPositif / expectedWajib) * 100) : 0;

      // Calculate current consecutive streak backwards from today (wajib complete = all 5 wajib positive/udzur)
      let currentStreak = 0;
      for (let i = 0; i < 30; i++) {
        const d = getDateDaysAgo(i);
        const dayWajib = sAllLogs.filter((l) => l.tanggal === d && wajibIds.has(l.ibadah_id));
        if (wajibIds.size > 0 && dayWajib.length >= wajibIds.size && dayWajib.every((l) => isPositiveStatus(l.status))) {
          currentStreak++;
        } else if (i === 0 && dayWajib.length === 0) {
          // Today hasn't been logged yet — don't prematurely zero yesterday's streak
          continue;
        } else {
          break;
        }
      }

      const berjamaahTotal = sPeriodLogs.filter((l) => l.status === 'berjamaah').length;
      const munfaridTotal = sPeriodLogs.filter((l) => l.status === 'munfarid').length;
      const terlambatTotal = sPeriodLogs.filter((l) => l.status === 'terlambat').length;
      const udzurTotal = sPeriodLogs.filter((l) => l.status === 'udzur').length;
      const tidakTotal = sPeriodLogs.filter((l) => l.status === 'tidak').length;

      const tilawahCount = sPeriodLogs.filter(
        (l) => masterById.get(l.ibadah_id)?.kategori === 'tilawah' && isPositiveStatus(l.status)
      ).length;

      return {
        santri_id: s.id,
        nis: s.nis,
        nama_lengkap: s.nama_lengkap,
        kelas_kamar: s.kelas_kamar,
        nama_wali: s.nama_wali,
        no_wa_wali: s.no_wa_wali,
        total_poin: totalPoin,
        konsistensi,
        persen_wajib: persenWajib,
        wajib_berjamaah: wajibBerjamaah,
        streak: currentStreak,
        berjamaah: berjamaahTotal,
        munfarid: munfaridTotal,
        terlambat: terlambatTotal,
        udzur: udzurTotal,
        tidak: tidakTotal,
        tilawah_hari: tilawahCount,
      };
    });

    santriSummary.sort((a, b) => b.streak - a.streak || b.total_poin - a.total_poin);

    const wajibKat = kategoriStats.find((k) => k.kategori === 'wajib');
    const totalPoinAll = logs.reduce((acc, l) => acc + l.poin_diperoleh, 0);
    const totalBerjamaah = logs.filter((l) => l.status === 'berjamaah').length;
    const totalExpected = scopedSantri.length * masterList.length * dateList.length;

    res.json({
      range: { start_date: startDate, end_date: endDate, days },
      overview: {
        total_santri: scopedSantri.length,
        total_log: logs.length,
        total_poin: totalPoinAll,
        rata_disiplin_wajib: wajibKat?.persentase ?? 0,
        persen_berjamaah_total: totalExpected > 0 ? Math.round((totalBerjamaah / totalExpected) * 100) : 0,
        top_streak: santriSummary[0]?.streak ?? 0,
        top_santri_nama: santriSummary[0]?.nama_lengkap ?? '-',
      },
      kategori: kategoriStats,
      daily: dailyStats,
      santri_ranking: santriSummary,
    });
  });

  // ==================== EXPORT CSV (Admin Only) ====================

  router.get('/export/csv', requireAuth, requireRole('admin'), (_req, res: Response) => {
    const santriMap = new Map(store.listSantri().map((s) => [s.id, s]));
    const masterMap = new Map(store.listMasterIbadah().map((m) => [m.id, m]));
    const userMap = new Map(store.listUsers().map((u) => [u.id, u]));
    const logs = store.listLogs({});

    const header = [
      'ID Log',
      'Tanggal',
      'NIS',
      'Nama Santri',
      'Kelas / Kamar',
      'Ibadah',
      'Kategori',
      'Status',
      'Poin',
      'Dicatat Oleh',
      'Catatan',
    ]
      .map(csvCell)
      .join(',');

    const rows = logs.map((l) => {
      const s = santriMap.get(l.santri_id);
      const m = masterMap.get(l.ibadah_id);
      const u = l.dicatat_oleh ? userMap.get(l.dicatat_oleh) : undefined;
      return [
        l.id,
        l.tanggal,
        s?.nis ?? '',
        s?.nama_lengkap ?? '',
        s?.kelas_kamar ?? '',
        m?.nama_ibadah ?? '',
        m?.kategori ?? '',
        l.status,
        l.poin_diperoleh,
        u?.nama_lengkap ?? '',
        l.catatan,
      ]
        .map(csvCell)
        .join(',');
    });

    const csv = '\uFEFF' + [header, ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="mutabaah-ulul-albab.csv"');
    res.send(csv);
  });

  return router;
}
