import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Moon, Sun, User as UserIcon } from 'lucide-react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { User } from '../types';

interface AuthScreenProps {
  needsSetup: boolean;
  initialError?: string | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onRequireSetup?: () => void;
  onAuthenticated: (user: User) => void;
}

export function AuthScreen({
  needsSetup,
  initialError = null,
  isDark,
  onToggleTheme,
  onRequireSetup,
  onAuthenticated,
}: AuthScreenProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('H. Ahmad Fauzi');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  async function handleSetup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak sama.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/setup', {
        method: 'POST',
        body: JSON.stringify({ password, nama_lengkap: namaLengkap }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyelesaikan pengaturan awal.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError('Masukkan username dan password Anda.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      if (
        err &&
        typeof err === 'object' &&
        'data' in err &&
        typeof (err as { data?: unknown }).data === 'object' &&
        (err as { data?: { needsSetup?: boolean } }).data?.needsSetup
      ) {
        onRequireSetup?.();
        setError('Akun admin belum diaktifkan. Silakan buat password awal di formulir ini.');
      } else {
        setError(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-body)] text-[var(--text-main)] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
        <div className="text-lg font-bold tracking-tight text-[#1E3A52] dark:text-slate-100 whitespace-nowrap shrink-0">
          Ulul Albab
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          aria-label="Ubah tema terang atau gelap"
        >
          {isDark ? <Sun className="w-4 h-4 text-[#D4B263]" /> : <Moon className="w-4 h-4 text-[#2F5D7C]" />}
          <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Visual / Institutional Panel */}
        <section className="lg:col-span-7 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1E3A52] via-[#2F5D7C] to-[#1E3A52] text-white p-7 sm:p-10 flex flex-col justify-between min-h-[300px]">
          <div className="islamic-lattice absolute inset-0 pointer-events-none" aria-hidden="true" />
          <div className="relative z-10">
            <p className="font-arabic text-2xl sm:text-3xl text-[#E8C97A] leading-relaxed mb-4" dir="rtl">
              وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-balance max-w-xl">
              Sistem Monitoring Ibadah Santri &amp; Siswa TPQ Ulul Albab
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed max-w-lg">
              Buku Mutaba&apos;ah Yaumiyah digital Yayasan Adrikma Ulul Albab, Cileungsi — Bogor.
              Membantu Ustadz/Pembina dan Orang Tua memantau shalat lima waktu, tilawah, dzikir,
              dan adab harian secara selaras.
            </p>
          </div>

          <div className="relative z-10 mt-8 pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div>
              <div className="text-slate-300">Checklist Cepat</div>
              <div className="font-semibold text-white mt-0.5">1-klik di ponsel</div>
            </div>
            <div>
              <div className="text-slate-300">Streak Otomatis</div>
              <div className="font-semibold text-white mt-0.5">Shalat 5 waktu</div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-slate-300">Sinergi Rumah</div>
              <div className="font-semibold text-white mt-0.5">Laporan WhatsApp</div>
            </div>
          </div>
        </section>

        {/* Auth Form Card */}
        <section className="lg:col-span-5 bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-[var(--text-main)]">
              {needsSetup ? 'Pengaturan Awal Admin' : 'Masuk ke Mutaba\u0027ah'}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed">
              {needsSetup
                ? 'Buat password pertama untuk mengaktifkan akun Admin, Ustadz, Kepsek, dan Wali Santri.'
                : 'Gunakan akun yang terdaftar untuk mengakses dasbor sesuai peran Anda.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-[#D97706]/40 bg-[#D97706]/10 px-4 py-3 text-sm text-[#B45309] dark:text-[#FBBF24]"
            >
              {error}
            </div>
          )}

          {needsSetup ? (
            <form onSubmit={handleSetup} className="space-y-4">
              <div>
                <label htmlFor="setup-nama" className="block text-sm font-medium text-[var(--text-main)] mb-1.5">
                  Nama Lengkap Admin
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="setup-nama"
                    type="text"
                    required
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-[var(--text-main)] text-sm focus:border-[#2F5D7C]"
                    placeholder="Contoh: H. Ahmad Fauzi"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="setup-password" className="block text-sm font-medium text-[var(--text-main)] mb-1.5">
                  Password Baru (min. 6 karakter)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="setup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-11 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-[var(--text-main)] text-sm focus:border-[#2F5D7C]"
                    placeholder="Masukkan password admin"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="setup-confirm" className="block text-sm font-medium text-[var(--text-main)] mb-1.5">
                  Konfirmasi Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="setup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-[var(--text-main)] text-sm focus:border-[#2F5D7C]"
                    placeholder="Ulangi password"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] mt-2 rounded-xl bg-[#2F5D7C] hover:bg-[#1E3A52] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Menyimpan...' : 'Aktifkan Sistem & Masuk'}
              </button>

              <p className="text-xs text-[var(--text-muted)] leading-relaxed pt-1">
                Username awal yang tersedia setelah aktivasi: <span className="font-semibold text-[var(--text-main)]">admin</span>,{' '}
                <span className="font-semibold text-[var(--text-main)]">ustadz</span>,{' '}
                <span className="font-semibold text-[var(--text-main)]">kepsek</span>, dan{' '}
                <span className="font-semibold text-[var(--text-main)]">ortu</span>.
              </p>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-username" className="block text-sm font-medium text-[var(--text-main)] mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-[var(--text-main)] text-sm focus:border-[#2F5D7C]"
                    placeholder="admin / ustadz / kepsek / ortu"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-[var(--text-main)] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-11 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-[var(--text-main)] text-sm focus:border-[#2F5D7C]"
                    placeholder="Masukkan password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] mt-2 rounded-xl bg-[#2F5D7C] hover:bg-[#1E3A52] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Memeriksa...' : 'Masuk'}
              </button>

              <p className="text-xs text-[var(--text-muted)] pt-2">
                Akun peran: <span className="font-medium text-[var(--text-main)]">admin</span> ·{' '}
                <span className="font-medium text-[var(--text-main)]">ustadz</span> ·{' '}
                <span className="font-medium text-[var(--text-main)]">kepsek</span> ·{' '}
                <span className="font-medium text-[var(--text-main)]">ortu</span>
              </p>
            </form>
          )}
        </section>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 text-xs text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2">
        <span>Yayasan Adrikma Ulul Albab · Cileungsi, Bogor</span>
        <span>Mutaba&apos;ah Yaumiyah Digital</span>
      </footer>
    </div>
  );
}
