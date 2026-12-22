import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckSquare,
  Database,
  LayoutDashboard,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import { AdminManageView } from './components/AdminManageView';
import { AuthScreen } from './components/AuthScreen';
import { ChecklistView } from './components/ChecklistView';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { PrintReport } from './components/PrintReport';
import { WaReportModal } from './components/WaReportModal';
import { ApiError, apiRequest, setAuthToken } from './lib/api';
import { ROLE_LABEL, getRecentDates, todayWib } from './lib/format';
import type {
  ActiveView,
  IbadahKategori,
  IbadahStatus,
  LogIbadah,
  MasterIbadah,
  Santri,
  SantriRanking,
  StatsResponse,
  User,
  UserRole,
} from './types';

function readInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('ulul-albab-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const [booting, setBooting] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const [activeView, setActiveView] = useState<ActiveView>('ringkasan');
  const [days, setDays] = useState(7);
  const [selectedKelas, setSelectedKelas] = useState('semua');
  const [selectedDate, setSelectedDate] = useState(todayWib());
  const [selectedSantriId, setSelectedSantriId] = useState<number | null>(null);

  const [santriList, setSantriList] = useState<Santri[]>([]);
  const [masterList, setMasterList] = useState<MasterIbadah[]>([]);
  const [logs, setLogs] = useState<LogIbadah[]>([]);
  const [userList, setUserList] = useState<User[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);

  const [loadingData, setLoadingData] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [waModalTarget, setWaModalTarget] = useState<SantriRanking | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Sync light/dark theme on documentElement
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('ulul-albab-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 3000);
  }, []);

  // Check first-run setup status on boot
  useEffect(() => {
    let active = true;
    apiRequest<{ needsSetup: boolean }>('/api/auth/setup-status')
      .then((res) => {
        if (active) {
          setNeedsSetup(Boolean(res.needsSetup));
          setBootError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setNeedsSetup(false);
          setBootError(err instanceof Error ? err.message : 'Gagal menghubungi server API.');
        }
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setSantriList([]);
    setMasterList([]);
    setLogs([]);
    setUserList([]);
    setStats(null);
    setSelectedSantriId(null);
    setActiveView('ringkasan');
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const startDates = getRecentDates(Math.max(14, days));
      const startDate = startDates[0];
      const endDate = todayWib();

      const requests: [
        Promise<{ santri: Santri[] }>,
        Promise<{ master: MasterIbadah[] }>,
        Promise<{ logs: LogIbadah[] }>,
        Promise<StatsResponse>,
      ] = [
        apiRequest<{ santri: Santri[] }>('/api/santri'),
        apiRequest<{ master: MasterIbadah[] }>('/api/ibadah/master'),
        apiRequest<{ logs: LogIbadah[] }>(
          `/api/ibadah/log?start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`
        ),
        apiRequest<StatsResponse>(
          `/api/stats?days=${days}&kelas=${encodeURIComponent(selectedKelas)}`
        ),
      ];

      const [santriRes, masterRes, logsRes, statsRes] = await Promise.all(requests);
      setSantriList(santriRes.santri);
      setMasterList(masterRes.master);
      setLogs(logsRes.logs);
      setStats(statsRes);

      if (santriRes.santri.length > 0) {
        setSelectedSantriId((prev) =>
          prev && santriRes.santri.some((s) => s.id === prev) ? prev : santriRes.santri[0].id
        );
      }

      if (user.role === 'admin') {
        const usersRes = await apiRequest<{ users: User[] }>('/api/users');
        setUserList(usersRes.users);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Gagal memuat data.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [user, days, selectedKelas, handleLogout, showToast]);

  useEffect(() => {
    if (user) {
      void loadWorkspaceData();
    }
  }, [user, loadWorkspaceData]);

  const kelasList = useMemo(() => {
    const set = new Set(santriList.map((s) => s.kelas_kamar));
    return Array.from(set).sort();
  }, [santriList]);

  async function refreshStatsAndLogs() {
    if (!user) return;
    const startDates = getRecentDates(Math.max(14, days));
    const [logsRes, statsRes] = await Promise.all([
      apiRequest<{ logs: LogIbadah[] }>(
        `/api/ibadah/log?start_date=${encodeURIComponent(startDates[0])}&end_date=${encodeURIComponent(todayWib())}`
      ),
      apiRequest<StatsResponse>(
        `/api/stats?days=${days}&kelas=${encodeURIComponent(selectedKelas)}`
      ),
    ]);
    setLogs(logsRes.logs);
    setStats(statsRes);
  }

  async function handleUpsertLog(
    santriId: number,
    ibadahId: number,
    status: IbadahStatus,
    catatan?: string
  ) {
    const key = `${santriId}-${ibadahId}-${selectedDate}`;
    setSavingKey(key);
    try {
      const res = await apiRequest<{ log: LogIbadah }>('/api/ibadah/log', {
        method: 'POST',
        body: JSON.stringify({
          santri_id: santriId,
          ibadah_id: ibadahId,
          tanggal: selectedDate,
          status,
          catatan,
        }),
      });
      setLogs((prev) => {
        const idx = prev.findIndex(
          (l) =>
            l.santri_id === res.log.santri_id &&
            l.ibadah_id === res.log.ibadah_id &&
            l.tanggal === res.log.tanggal
        );
        if (idx === -1) return [res.log, ...prev];
        const next = [...prev];
        next[idx] = res.log;
        return next;
      });
      const statsRes = await apiRequest<StatsResponse>(
        `/api/stats?days=${days}&kelas=${encodeURIComponent(selectedKelas)}`
      );
      setStats(statsRes);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan checklist.', 'error');
    } finally {
      setSavingKey(null);
    }
  }

  async function handleBulkWajibBerjamaah(santriId: number) {
    const key = `bulk-${santriId}-${selectedDate}`;
    setSavingKey(key);
    try {
      const res = await apiRequest<{ logs: LogIbadah[]; count: number }>('/api/ibadah/log/bulk', {
        method: 'POST',
        body: JSON.stringify({
          santri_id: santriId,
          tanggal: selectedDate,
          status: 'berjamaah',
          kategori: 'wajib',
        }),
      });
      await refreshStatsAndLogs();
      showToast(`${res.count} shalat wajib ditandai Berjamaah.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan bulk checklist.', 'error');
    } finally {
      setSavingKey(null);
    }
  }

  async function handleDeleteLog(id: number) {
    try {
      await apiRequest(`/api/ibadah/log/${id}`, { method: 'DELETE' });
      await refreshStatsAndLogs();
      showToast('Log ibadah dihapus.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus log.', 'error');
    }
  }

  // Admin CRUD handlers
  async function handleCreateSantri(payload: {
    nis: string;
    nama_lengkap: string;
    kelas_kamar: string;
    nama_wali: string;
    no_wa_wali: string;
    wali_user_id: number | null;
  }) {
    try {
      await apiRequest('/api/santri', { method: 'POST', body: JSON.stringify(payload) });
      await loadWorkspaceData();
      showToast('Santri baru berhasil ditambahkan.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah santri.', 'error');
    }
  }

  async function handleUpdateSantri(
    id: number,
    payload: Partial<{
      nis: string;
      nama_lengkap: string;
      kelas_kamar: string;
      nama_wali: string;
      no_wa_wali: string;
      wali_user_id: number | null;
    }>
  ) {
    try {
      await apiRequest(`/api/santri/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      await loadWorkspaceData();
      showToast('Data santri diperbarui.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui santri.', 'error');
    }
  }

  async function handleDeleteSantri(id: number) {
    try {
      await apiRequest(`/api/santri/${id}`, { method: 'DELETE' });
      await loadWorkspaceData();
      showToast('Data santri dihapus.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus santri.', 'error');
    }
  }

  async function handleCreateMaster(payload: {
    nama_ibadah: string;
    kategori: IbadahKategori;
    bobot_poin: number;
  }) {
    try {
      await apiRequest('/api/ibadah/master', { method: 'POST', body: JSON.stringify(payload) });
      await loadWorkspaceData();
      showToast('Item ibadah ditambahkan.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah ibadah.', 'error');
    }
  }

  async function handleUpdateMaster(
    id: number,
    payload: Partial<{ nama_ibadah: string; kategori: IbadahKategori; bobot_poin: number }>
  ) {
    try {
      await apiRequest(`/api/ibadah/master/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      await loadWorkspaceData();
      showToast('Master ibadah diperbarui.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui ibadah.', 'error');
    }
  }

  async function handleDeleteMaster(id: number) {
    try {
      await apiRequest(`/api/ibadah/master/${id}`, { method: 'DELETE' });
      await loadWorkspaceData();
      showToast('Item ibadah dihapus.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus ibadah.', 'error');
    }
  }

  async function handleCreateUser(payload: {
    username: string;
    password: string;
    nama_lengkap: string;
    role: UserRole;
  }) {
    try {
      await apiRequest('/api/users', { method: 'POST', body: JSON.stringify(payload) });
      await loadWorkspaceData();
      showToast('Akun pengguna berhasil dibuat.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat akun.', 'error');
    }
  }

  async function handleDeleteUser(id: number) {
    try {
      await apiRequest(`/api/users/${id}`, { method: 'DELETE' });
      await loadWorkspaceData();
      showToast('Akun pengguna dihapus.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus akun.', 'error');
    }
  }

  const navItems: Array<{ id: ActiveView; label: string; icon: typeof LayoutDashboard }> = useMemo(() => {
    const base: Array<{ id: ActiveView; label: string; icon: typeof LayoutDashboard }> = [
      { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
      { id: 'checklist', label: 'Checklist', icon: CheckSquare },
      { id: 'riwayat', label: 'Riwayat', icon: CalendarDays },
    ];
    if (user?.role === 'admin') {
      base.push({ id: 'kelola', label: 'Kelola Data', icon: Database });
    }
    return base;
  }, [user?.role]);

  if (booting) {
    return (
      <div className="min-h-screen bg-[var(--bg-body)] flex items-center justify-center">
        <div className="text-sm text-[var(--text-muted)]">Memuat Mutaba&apos;ah Ulul Albab...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        needsSetup={needsSetup}
        initialError={bootError}
        isDark={theme === 'dark'}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onRequireSetup={() => setNeedsSetup(true)}
        onAuthenticated={(authenticatedUser) => {
          setNeedsSetup(false);
          setBootError(null);
          setUser(authenticatedUser);
          setActiveView(authenticatedUser.role === 'guru' ? 'checklist' : 'ringkasan');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-body)] text-[var(--text-main)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 bg-[var(--bg-card)] border-r border-[var(--border-hairline)] flex-col z-30 no-print">
        <div className="px-6 py-5 border-b border-[var(--border-hairline)]">
          <div className="text-lg font-bold tracking-tight text-[#1E3A52] dark:text-slate-100">
            Ulul Albab
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5">
            Mutaba&apos;ah Yaumiyah
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Menu utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#2F5D7C] text-white'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border-hairline)] space-y-3">
          <div className="px-2">
            <div className="text-sm font-semibold text-[var(--text-main)] truncate">
              {user.nama_lengkap}
            </div>
            <div className="text-xs text-[var(--text-muted)] truncate">
              {ROLE_LABEL[user.role]}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] hover:bg-[var(--bg-subtle)] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              aria-label="Ubah tema"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[#D4B263]" /> : <Moon className="w-3.5 h-3.5 text-[#2F5D7C]" />}
              <span>{theme === 'dark' ? 'Terang' : 'Gelap'}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] hover:bg-[var(--bg-subtle)] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header (<= 52px for 15% sticky cap) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 bg-[var(--bg-card)]/92 backdrop-blur-md border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 no-print">
        <span className="text-base font-bold tracking-tight text-[#1E3A52] dark:text-slate-100 whitespace-nowrap truncate">
          Ulul Albab
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Ubah tema terang atau gelap"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#D4B263]" /> : <Moon className="w-4 h-4 text-[#2F5D7C]" />}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Keluar dari akun"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="lg:pl-64 pb-24 lg:pb-10 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {activeView === 'ringkasan' && (
            <DashboardView
              user={user}
              stats={stats}
              loading={loadingData}
              days={days}
              selectedKelas={selectedKelas}
              kelasList={kelasList}
              onChangeDays={setDays}
              onChangeKelas={setSelectedKelas}
              onNavigate={setActiveView}
              onOpenWaModal={setWaModalTarget}
              onPrintReport={() => window.print()}
            />
          )}

          {activeView === 'checklist' && (
            <ChecklistView
              user={user}
              santriList={santriList}
              masterList={masterList}
              logs={logs}
              rankings={stats?.santri_ranking || []}
              selectedDate={selectedDate}
              selectedKelas={selectedKelas}
              selectedSantriId={selectedSantriId}
              kelasList={kelasList}
              savingKey={savingKey}
              onSelectDate={setSelectedDate}
              onSelectKelas={setSelectedKelas}
              onSelectSantri={setSelectedSantriId}
              onUpsertLog={handleUpsertLog}
              onBulkWajibBerjamaah={handleBulkWajibBerjamaah}
              onOpenWaModal={setWaModalTarget}
            />
          )}

          {activeView === 'riwayat' && (
            <HistoryView
              user={user}
              santriList={santriList}
              masterList={masterList}
              logs={logs}
              rankings={stats?.santri_ranking || []}
              selectedSantriId={selectedSantriId}
              onSelectSantri={setSelectedSantriId}
              onDeleteLog={handleDeleteLog}
              onPrintReport={() => window.print()}
            />
          )}

          {activeView === 'kelola' && user.role === 'admin' && (
            <AdminManageView
              currentUser={user}
              santriList={santriList}
              masterList={masterList}
              userList={userList}
              onCreateSantri={handleCreateSantri}
              onUpdateSantri={handleUpdateSantri}
              onDeleteSantri={handleDeleteSantri}
              onCreateMaster={handleCreateMaster}
              onUpdateMaster={handleUpdateMaster}
              onDeleteMaster={handleDeleteMaster}
              onCreateUser={handleCreateUser}
              onDeleteUser={handleDeleteUser}
              onNotify={showToast}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar (58px, total sticky <= 110px = ~13% of 844px mobile) */}
      <nav
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[58px] bg-[var(--bg-card)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] grid no-print ${
          navItems.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
        }`}
        aria-label="Navigasi bawah"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                active ? 'text-[#2F5D7C] dark:text-[#7FB3D5]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 right-4 z-50 px-4 py-3 rounded-xl text-sm font-medium border shadow-sm no-print ${
            toast.type === 'error'
              ? 'bg-[#FEF3C7] dark:bg-[#451A03] border-[#D97706]/40 text-[#92400E] dark:text-[#FCD34D]'
              : 'bg-[var(--bg-card)] border-[#16A34A]/40 text-[#15803D] dark:text-[#4ADE80]'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* WhatsApp Modal */}
      {waModalTarget && stats && (
        <WaReportModal
          ranking={waModalTarget}
          rangeStart={stats.range.start_date}
          rangeEnd={stats.range.end_date}
          onClose={() => setWaModalTarget(null)}
        />
      )}

      {/* Formal A4 Print Report */}
      <PrintReport user={user} stats={stats} />
    </div>
  );
}
