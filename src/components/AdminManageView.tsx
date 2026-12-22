import { useState, type FormEvent } from 'react';
import { Download, Pencil, Plus, Trash2, X } from 'lucide-react';
import { downloadCsvExport } from '../lib/api';
import { KATEGORI_LABEL, ROLE_LABEL } from '../lib/format';
import type { IbadahKategori, MasterIbadah, Santri, User, UserRole } from '../types';

interface AdminManageViewProps {
  currentUser: User;
  santriList: Santri[];
  masterList: MasterIbadah[];
  userList: User[];
  onCreateSantri: (payload: {
    nis: string;
    nama_lengkap: string;
    kelas_kamar: string;
    nama_wali: string;
    no_wa_wali: string;
    wali_user_id: number | null;
  }) => Promise<void>;
  onUpdateSantri: (
    id: number,
    payload: Partial<{
      nis: string;
      nama_lengkap: string;
      kelas_kamar: string;
      nama_wali: string;
      no_wa_wali: string;
      wali_user_id: number | null;
    }>
  ) => Promise<void>;
  onDeleteSantri: (id: number) => Promise<void>;
  onCreateMaster: (payload: {
    nama_ibadah: string;
    kategori: IbadahKategori;
    bobot_poin: number;
  }) => Promise<void>;
  onUpdateMaster: (
    id: number,
    payload: Partial<{ nama_ibadah: string; kategori: IbadahKategori; bobot_poin: number }>
  ) => Promise<void>;
  onDeleteMaster: (id: number) => Promise<void>;
  onCreateUser: (payload: {
    username: string;
    password: string;
    nama_lengkap: string;
    role: UserRole;
  }) => Promise<void>;
  onDeleteUser: (id: number) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type AdminTab = 'santri' | 'master' | 'users';

export function AdminManageView({
  currentUser,
  santriList,
  masterList,
  userList,
  onCreateSantri,
  onUpdateSantri,
  onDeleteSantri,
  onCreateMaster,
  onUpdateMaster,
  onDeleteMaster,
  onCreateUser,
  onDeleteUser,
  onNotify,
}: AdminManageViewProps) {
  const [tab, setTab] = useState<AdminTab>('santri');
  const [exporting, setExporting] = useState(false);

  // Santri form
  const [editingSantriId, setEditingSantriId] = useState<number | null>(null);
  const [nis, setNis] = useState('');
  const [namaSantri, setNamaSantri] = useState('');
  const [kelasKamar, setKelasKamar] = useState('Tahfidz A');
  const [namaWali, setNamaWali] = useState('');
  const [noWaWali, setNoWaWali] = useState('');
  const [waliUserId, setWaliUserId] = useState<string>('');

  // Master ibadah form
  const [editingMasterId, setEditingMasterId] = useState<number | null>(null);
  const [namaIbadah, setNamaIbadah] = useState('');
  const [kategori, setKategori] = useState<IbadahKategori>('sunnah');
  const [bobotPoin, setBobotPoin] = useState('12');

  // User form
  const [username, setUsername] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [namaUser, setNamaUser] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('guru');

  const ortuUsers = userList.filter((u) => u.role === 'ortu');

  function resetSantriForm() {
    setEditingSantriId(null);
    setNis('');
    setNamaSantri('');
    setKelasKamar('Tahfidz A');
    setNamaWali('');
    setNoWaWali('');
    setWaliUserId('');
  }

  function startEditSantri(s: Santri) {
    setEditingSantriId(s.id);
    setNis(s.nis);
    setNamaSantri(s.nama_lengkap);
    setKelasKamar(s.kelas_kamar);
    setNamaWali(s.nama_wali);
    setNoWaWali(s.no_wa_wali);
    setWaliUserId(s.wali_user_id ? String(s.wali_user_id) : '');
  }

  async function submitSantri(e: FormEvent) {
    e.preventDefault();
    const payload = {
      nis: nis.trim(),
      nama_lengkap: namaSantri.trim(),
      kelas_kamar: kelasKamar.trim(),
      nama_wali: namaWali.trim(),
      no_wa_wali: noWaWali.trim(),
      wali_user_id: waliUserId ? Number(waliUserId) : null,
    };
    if (editingSantriId) {
      await onUpdateSantri(editingSantriId, payload);
    } else {
      await onCreateSantri(payload);
    }
    resetSantriForm();
  }

  function resetMasterForm() {
    setEditingMasterId(null);
    setNamaIbadah('');
    setKategori('sunnah');
    setBobotPoin('12');
  }

  function startEditMaster(m: MasterIbadah) {
    setEditingMasterId(m.id);
    setNamaIbadah(m.nama_ibadah);
    setKategori(m.kategori);
    setBobotPoin(String(m.bobot_poin));
  }

  async function submitMaster(e: FormEvent) {
    e.preventDefault();
    const payload = {
      nama_ibadah: namaIbadah.trim(),
      kategori,
      bobot_poin: Math.max(1, Math.min(100, Number(bobotPoin) || 10)),
    };
    if (editingMasterId) {
      await onUpdateMaster(editingMasterId, payload);
    } else {
      await onCreateMaster(payload);
    }
    resetMasterForm();
  }

  async function submitUser(e: FormEvent) {
    e.preventDefault();
    await onCreateUser({
      username: username.trim(),
      password: userPassword,
      nama_lengkap: namaUser.trim(),
      role: userRole,
    });
    setUsername('');
    setUserPassword('');
    setNamaUser('');
    setUserRole('guru');
  }

  async function handleExport() {
    setExporting(true);
    try {
      await downloadCsvExport();
      onNotify('Berkas CSV Mutaba\u0027ah berhasil diunduh.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengekspor CSV.', 'error');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-main)]">
            Kelola Data Yayasan
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Atur daftar santri, master item ibadah &amp; bobot poin, akun pengguna, dan ekspor CSV
          </p>
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={handleExport}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 self-start sm:self-auto whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{exporting ? 'Mengunduh...' : 'Export CSV'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] self-start w-full sm:w-auto overflow-x-auto no-scrollbar">
        {[
          { id: 'santri' as AdminTab, label: `Santri (${santriList.length})` },
          { id: 'master' as AdminTab, label: `Master Ibadah (${masterList.length})` },
          { id: 'users' as AdminTab, label: `Pengguna (${userList.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex-1 sm:flex-initial min-h-[38px] px-4 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === item.id
                ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB: SANTRI */}
      {tab === 'santri' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={submitSantri}
            className="lg:col-span-4 bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--text-main)]">
                {editingSantriId ? 'Edit Santri' : 'Tambah Santri'}
              </h2>
              {editingSantriId && (
                <button
                  type="button"
                  onClick={resetSantriForm}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-main)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Batal
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">NIS</label>
              <input
                required
                value={nis}
                onChange={(e) => setNis(e.target.value)}
                placeholder="UA-2026-007"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Nama Lengkap</label>
              <input
                required
                value={namaSantri}
                onChange={(e) => setNamaSantri(e.target.value)}
                placeholder="Nama lengkap santri"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Kelas / Kamar</label>
              <input
                required
                value={kelasKamar}
                onChange={(e) => setKelasKamar(e.target.value)}
                placeholder="Tahfidz A / Iqro' 4 / Asrama Putra 1"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Nama Wali</label>
              <input
                required
                value={namaWali}
                onChange={(e) => setNamaWali(e.target.value)}
                placeholder="Ibu / Bapak..."
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">No. WhatsApp Wali</label>
              <input
                value={noWaWali}
                onChange={(e) => setNoWaWali(e.target.value)}
                placeholder="6281234567890"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Tautkan Akun Wali</label>
              <select
                value={waliUserId}
                onChange={(e) => setWaliUserId(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              >
                <option value="">Belum ditautkan</option>
                {ortuUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nama_lengkap} ({u.username})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingSantriId ? 'Simpan Perubahan' : 'Tambahkan Santri'}</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-left text-xs font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Santri</th>
                  <th className="py-2.5 px-3">Kelas / Kamar</th>
                  <th className="py-2.5 px-3">Wali &amp; WhatsApp</th>
                  <th className="py-2.5 pl-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {santriList.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[var(--text-main)]">{s.nama_lengkap}</div>
                      <div className="text-xs text-[var(--text-muted)] tabular-nums">{s.nis}</div>
                    </td>
                    <td className="py-3 px-3 text-[var(--text-muted)] whitespace-nowrap">{s.kelas_kamar}</td>
                    <td className="py-3 px-3">
                      <div className="text-xs font-medium text-[var(--text-main)]">{s.nama_wali}</div>
                      <div className="text-xs text-[var(--text-muted)] tabular-nums">{s.no_wa_wali || '—'}</div>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEditSantri(s)}
                        className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg text-[var(--text-muted)] hover:text-[#2F5D7C] hover:bg-[var(--bg-subtle)] cursor-pointer mr-1"
                        aria-label={`Edit ${s.nama_lengkap}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSantri(s.id)}
                        className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg text-[var(--text-muted)] hover:text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer"
                        aria-label={`Hapus ${s.nama_lengkap}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: MASTER IBADAH */}
      {tab === 'master' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={submitMaster}
            className="lg:col-span-4 bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--text-main)]">
                {editingMasterId ? 'Edit Item Ibadah' : 'Tambah Item Ibadah'}
              </h2>
              {editingMasterId && (
                <button
                  type="button"
                  onClick={resetMasterForm}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-main)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Batal
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Nama Ibadah</label>
              <input
                required
                value={namaIbadah}
                onChange={(e) => setNamaIbadah(e.target.value)}
                placeholder="Contoh: Shalat Tahajud"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Kategori</label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as IbadahKategori)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              >
                <option value="wajib">Shalat Wajib</option>
                <option value="sunnah">Sunnah &amp; Dzikir</option>
                <option value="tilawah">Tilawah Al-Qur&apos;an</option>
                <option value="adab">Adab Harian</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Bobot Poin (1–100)
              </label>
              <input
                required
                type="number"
                min={1}
                max={100}
                value={bobotPoin}
                onChange={(e) => setBobotPoin(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)] tabular-nums"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingMasterId ? 'Simpan Perubahan' : 'Tambahkan Ibadah'}</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5 overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-left text-xs font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Nama Ibadah</th>
                  <th className="py-2.5 px-3">Kategori</th>
                  <th className="py-2.5 px-3 text-right">Bobot Poin</th>
                  <th className="py-2.5 pl-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {masterList.map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="py-3 pr-3 font-semibold text-[var(--text-main)]">{m.nama_ibadah}</td>
                    <td className="py-3 px-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {KATEGORI_LABEL[m.kategori]}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums text-[var(--text-main)]">
                      {m.bobot_poin}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEditMaster(m)}
                        className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg text-[var(--text-muted)] hover:text-[#2F5D7C] hover:bg-[var(--bg-subtle)] cursor-pointer mr-1"
                        aria-label={`Edit ${m.nama_ibadah}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMaster(m.id)}
                        className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg text-[var(--text-muted)] hover:text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer"
                        aria-label={`Hapus ${m.nama_ibadah}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: USERS */}
      {tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={submitUser}
            className="lg:col-span-4 bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3.5"
          >
            <h2 className="text-base font-bold text-[var(--text-main)]">Tambah Akun Pengguna</h2>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Username</label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ustadz.budi"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Nama Lengkap</label>
              <input
                required
                value={namaUser}
                onChange={(e) => setNamaUser(e.target.value)}
                placeholder="Ustadz / Ibu / Bapak..."
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Peran</label>
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value as UserRole)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              >
                <option value="guru">Guru / Pembina</option>
                <option value="ortu">Orang Tua / Wali</option>
                <option value="kepsek">Kepala Sekolah</option>
                <option value="admin">Admin Yayasan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Password (min. 6 karakter)
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={userPassword}
                onChange={(e) => setUserPassword(e.target.value)}
                placeholder="Password akun"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Akun</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5 overflow-x-auto">
            <table className="w-full min-w-[460px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-left text-xs font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Nama Lengkap</th>
                  <th className="py-2.5 px-3">Username</th>
                  <th className="py-2.5 px-3">Peran</th>
                  <th className="py-2.5 pl-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {userList.map((u) => (
                  <tr key={u.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="py-3 pr-3 font-semibold text-[var(--text-main)]">{u.nama_lengkap}</td>
                    <td className="py-3 px-3 text-xs text-[var(--text-muted)]">{u.username}</td>
                    <td className="py-3 px-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {ROLE_LABEL[u.role]}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      {u.id === currentUser.id ? (
                        <span className="text-xs text-[var(--text-muted)]">Aktif</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onDeleteUser(u.id)}
                          className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg text-[var(--text-muted)] hover:text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer"
                          aria-label={`Hapus ${u.username}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
