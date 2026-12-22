import { Flame, MessageCircle, Printer, CheckSquare, ArrowRight } from 'lucide-react';
import {
  KATEGORI_LABEL,
  ROLE_LABEL,
  formatDayMonth,
  formatLongDate,
  todayWib,
} from '../lib/format';
import type { ActiveView, SantriRanking, StatsResponse, User } from '../types';

interface DashboardViewProps {
  user: User;
  stats: StatsResponse | null;
  loading: boolean;
  days: number;
  selectedKelas: string;
  kelasList: string[];
  onChangeDays: (days: number) => void;
  onChangeKelas: (kelas: string) => void;
  onNavigate: (view: ActiveView) => void;
  onOpenWaModal: (ranking: SantriRanking) => void;
  onPrintReport: () => void;
}

const KATEGORI_BAR_COLOR: Record<string, string> = {
  wajib: '#16A34A',
  sunnah: '#2563EB',
  tilawah: '#C9A24B',
  adab: '#E89B5B',
};

export function DashboardView({
  user,
  stats,
  loading,
  days,
  selectedKelas,
  kelasList,
  onChangeDays,
  onChangeKelas,
  onNavigate,
  onOpenWaModal,
  onPrintReport,
}: DashboardViewProps) {
  const isOrtu = user.role === 'ortu';
  const isKepsek = user.role === 'kepsek';
  const todayLabel = formatLongDate(todayWib());

  return (
    <div className="space-y-6">
      {/* Hero Banner with Islamic Geometric Lattice Motif */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1E3A52] via-[#2F5D7C] to-[#234863] text-white p-6 sm:p-8">
        <div className="islamic-lattice absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="font-arabic text-xl sm:text-2xl text-[#E8C97A] mb-2" dir="rtl">
              وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              Assalamu&apos;alaikum, {user.nama_lengkap}
            </h1>
            <p className="mt-2 text-sm text-slate-200 leading-relaxed">
              {ROLE_LABEL[user.role]} · {todayLabel} · Yayasan Adrikma Ulul Albab, Cileungsi — Bogor
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!isKepsek && (
              <button
                type="button"
                onClick={() => onNavigate('checklist')}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#E89B5B] hover:bg-[#DC8A47] text-[#1E293B] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckSquare className="w-4 h-4" />
                <span>{isOrtu ? 'Isi Ibadah di Rumah' : 'Checklist Harian'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onPrintReport}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-white border border-white/20 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Laporan</span>
            </button>
          </div>
        </div>
      </section>

      {/* Toolbar Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] self-start">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onChangeDays(d)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                days === d
                  ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {d} Hari
            </button>
          ))}
        </div>

        {!isOrtu && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => onChangeKelas('semua')}
              className={`min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                selectedKelas === 'semua'
                  ? 'bg-[#2F5D7C] text-white border-[#2F5D7C]'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-main)]'
              }`}
            >
              Semua Kelas
            </button>
            {kelasList.map((kelas) => (
              <button
                key={kelas}
                type="button"
                onClick={() => onChangeKelas(kelas)}
                className={`min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  selectedKelas === kelas
                    ? 'bg-[#2F5D7C] text-white border-[#2F5D7C]'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-main)]'
                }`}
              >
                {kelas}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4-Column Full-Width KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5">
          <div className="text-xs sm:text-sm text-[var(--text-muted)]">Disiplin Shalat Wajib</div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold tabular-nums text-[#16A34A] dark:text-[#4ADE80]">
            {loading || !stats ? '—' : `${stats.overview.rata_disiplin_wajib}%`}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            {days} hari terakhir
          </div>
        </div>

        <div className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5">
          <div className="text-xs sm:text-sm text-[var(--text-muted)]">Rasio Berjamaah</div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold tabular-nums text-[#2F5D7C] dark:text-[#7FB3D5]">
            {loading || !stats ? '—' : `${stats.overview.persen_berjamaah_total}%`}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            Dari seluruh item ibadah
          </div>
        </div>

        <div className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5">
          <div className="text-xs sm:text-sm text-[var(--text-muted)]">Total Poin Periode</div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold tabular-nums text-[var(--text-main)]">
            {loading || !stats ? '—' : stats.overview.total_poin.toLocaleString('id-ID')}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
            {stats ? `${stats.overview.total_log} catatan ibadah` : 'Memuat...'}
          </div>
        </div>

        <div className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5">
          <div className="text-xs sm:text-sm text-[var(--text-muted)]">Streak Terbaik</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-bold tabular-nums text-[#C9A24B]">
              {loading || !stats ? '—' : stats.overview.top_streak}
            </span>
            <span className="text-sm text-[var(--text-muted)]">hari</span>
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)] truncate">
            {stats?.overview.top_santri_nama || '—'}
          </div>
        </div>
      </section>

      {/* Pure CSS Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Horizontal CSS Bar Chart: Per Kategori */}
        <div className="lg:col-span-5 bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-main)]">
                Konsistensi per Kategori
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Persentase pelaksanaan aktif selama {days} hari
              </p>
            </div>
          </div>

          <div className="space-y-5 flex-1 flex flex-col justify-center">
            {loading || !stats ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-9 rounded-lg bg-[var(--bg-subtle)] animate-pulse" />
                ))}
              </div>
            ) : (
              stats.kategori.map((kat) => (
                <div key={kat.kategori} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-[var(--text-main)]">
                      {KATEGORI_LABEL[kat.kategori]}
                    </span>
                    <span className="text-xs text-[var(--text-muted)] tabular-nums">
                      {kat.berjamaah} berjamaah ·{' '}
                      <strong className="text-[var(--text-main)] font-semibold">{kat.persentase}%</strong>
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full css-bar-fill"
                      style={{
                        width: '100%',
                        backgroundColor: KATEGORI_BAR_COLOR[kat.kategori] || '#2F5D7C',
                        transform: `scaleX(${Math.max(0.02, Math.min(1, kat.persentase / 100))})`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#16A34A]" aria-hidden="true" />
              Berjamaah
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" aria-hidden="true" />
              Munfarid
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" aria-hidden="true" />
              Terlambat
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#64748B]" aria-hidden="true" />
              Udzur / Tidak
            </span>
          </div>
        </div>

        {/* Vertical CSS Bar Chart: Daily Trend */}
        <div className="lg:col-span-7 bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-6 flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-main)]">
                Grafik Shalat Wajib Harian
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {stats ? `${formatDayMonth(stats.range.start_date)} – ${formatDayMonth(stats.range.end_date)}` : 'Memuat rentang...'}
              </p>
            </div>
            <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums whitespace-nowrap">
              Skala 0–100%
            </span>
          </div>

          <div className="flex-1 min-h-[210px] flex items-end gap-2 sm:gap-3 pt-4 pb-2 overflow-x-auto no-scrollbar">
            {loading || !stats ? (
              <div className="w-full h-44 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
            ) : (
              stats.daily.map((day) => {
                const ratio = Math.max(0.04, Math.min(1, day.persen_wajib / 100));
                const color =
                  day.persen_wajib >= 85
                    ? '#16A34A'
                    : day.persen_wajib >= 65
                      ? '#2563EB'
                      : day.persen_wajib >= 40
                        ? '#D97706'
                        : '#64748B';
                return (
                  <div
                    key={day.tanggal}
                    className="flex-1 min-w-[34px] flex flex-col items-center gap-2"
                    title={`${formatLongDate(day.tanggal)}: ${day.persen_wajib}% (${day.poin} poin)`}
                  >
                    <span className="text-[11px] font-semibold tabular-nums text-[var(--text-muted)]">
                      {day.persen_wajib}%
                    </span>
                    <div className="w-full max-w-[44px] h-36 rounded-lg bg-[var(--bg-subtle)] relative overflow-hidden flex items-end">
                      <div
                        className="w-full h-full rounded-lg css-bar-fill-vertical"
                        style={{
                          backgroundColor: color,
                          transform: `scaleY(${ratio})`,
                        }}
                      />
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                      {day.tanggal.slice(8)}/{day.tanggal.slice(5, 7)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Hall of Fame / Streak Leaderboard */}
      <section className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-main)]">
              {isOrtu ? 'Progres & Streak Ananda' : 'Konsistensi Terbaik Santri'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Peringkat otomatis berdasarkan streak shalat 5 waktu berturut-turut dan total poin
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('riwayat')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2F5D7C] dark:text-[#7FB3D5] hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <span>Lihat Kalender Lengkap</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading || !stats ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
            ))}
          </div>
        ) : stats.santri_ranking.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--text-muted)]">
            Belum ada data santri yang dapat ditampilkan pada filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-left text-xs font-medium text-[var(--text-muted)]">
                  <th className="py-3 pr-4">Peringkat &amp; Santri</th>
                  <th className="py-3 px-3">Kelas / Kamar</th>
                  <th className="py-3 px-3 text-right">Shalat Wajib</th>
                  <th className="py-3 px-3 text-right">Streak</th>
                  <th className="py-3 px-3 text-right">Total Poin</th>
                  {!isOrtu && <th className="py-3 pl-3 text-right">Laporan WA</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {stats.santri_ranking.map((row, idx) => (
                  <tr
                    key={row.santri_id}
                    className="hover:bg-[var(--bg-subtle)]/60 transition-colors"
                  >
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                            idx === 0
                              ? 'bg-[#C9A24B]/20 text-[#8F6D1F] dark:text-[#E8C97A]'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--text-main)] truncate">
                            {row.nama_lengkap}
                          </div>
                          <div className="text-xs text-[var(--text-muted)] tabular-nums">
                            {row.nis} · {row.nama_wali}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-[var(--text-muted)] whitespace-nowrap">
                      {row.kelas_kamar}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums">
                      <span
                        className={`font-semibold ${
                          row.persen_wajib >= 85
                            ? 'text-[#16A34A] dark:text-[#4ADE80]'
                            : row.persen_wajib >= 65
                              ? 'text-[#2563EB] dark:text-[#60A5FA]'
                              : 'text-[#D97706] dark:text-[#FBBF24]'
                        }`}
                      >
                        {row.persen_wajib}%
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#C9A24B]">
                        <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                        {row.streak} hari
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold tabular-nums text-[var(--text-main)]">
                      {row.total_poin.toLocaleString('id-ID')}
                    </td>
                    {!isOrtu && (
                      <td className="py-3.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenWaModal(row)}
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-[#16A34A]/35 text-[#15803D] dark:text-[#4ADE80] hover:bg-[#16A34A]/10 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Kirim WA</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
