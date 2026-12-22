import { useMemo, useState } from 'react';
import { Flame, Printer, Trash2 } from 'lucide-react';
import {
  STATUS_META,
  formatDayMonth,
  formatShortDay,
  getRecentDates,
} from '../lib/format';
import type { IbadahStatus, LogIbadah, MasterIbadah, Santri, SantriRanking, User } from '../types';

interface HistoryViewProps {
  user: User;
  santriList: Santri[];
  masterList: MasterIbadah[];
  logs: LogIbadah[];
  rankings: SantriRanking[];
  selectedSantriId: number | null;
  onSelectSantri: (id: number) => void;
  onDeleteLog: (id: number) => Promise<void>;
  onPrintReport: () => void;
}

const STATUS_SYMBOL: Record<IbadahStatus, string> = {
  berjamaah: 'B',
  munfarid: 'M',
  terlambat: 'T',
  udzur: 'U',
  tidak: '–',
};

export function HistoryView({
  user,
  santriList,
  masterList,
  logs,
  rankings,
  selectedSantriId,
  onSelectSantri,
  onDeleteLog,
  onPrintReport,
}: HistoryViewProps) {
  const isAdmin = user.role === 'admin';
  const isOrtu = user.role === 'ortu';
  const [rangeDays, setRangeDays] = useState<7 | 14>(7);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const dates = useMemo(() => getRecentDates(rangeDays), [rangeDays]);

  const activeSantri =
    santriList.find((s) => s.id === selectedSantriId) || santriList[0] || null;
  const activeRank = rankings.find((r) => r.santri_id === activeSantri?.id) || null;

  const logLookup = useMemo(() => {
    const map = new Map<string, LogIbadah>();
    for (const l of logs) {
      map.set(`${l.santri_id}-${l.ibadah_id}-${l.tanggal}`, l);
    }
    return map;
  }, [logs]);

  const masterMap = useMemo(
    () => new Map(masterList.map((m) => [m.id, m])),
    [masterList]
  );

  const recentLogsForActive = useMemo(() => {
    if (!activeSantri) return [];
    const allowedDates = new Set(dates);
    return logs
      .filter((l) => l.santri_id === activeSantri.id && allowedDates.has(l.tanggal))
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.ibadah_id - b.ibadah_id);
  }, [activeSantri, logs, dates]);

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      await onDeleteLog(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-main)]">
            Kalender &amp; Riwayat Ibadah
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Pantau pola konsistensi harian, streak shalat 5 waktu, dan rincian catatan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
            {[7, 14].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setRangeDays(d as 7 | 14)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  rangeDays === d
                    ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {d} Hari
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onPrintReport}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-xs sm:text-sm font-medium cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Rapor</span>
          </button>
        </div>
      </div>

      {/* Santri Picker */}
      {!isOrtu && santriList.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {santriList.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSantri(s.id)}
              className={`min-h-[40px] px-3.5 rounded-xl border text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeSantri?.id === s.id
                  ? 'bg-[#2F5D7C] text-white border-[#2F5D7C]'
                  : 'bg-[var(--bg-card)] text-[var(--text-main)] border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {s.nama_lengkap}
            </button>
          ))}
        </div>
      )}

      {!activeSantri ? (
        <div className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
          Belum ada data santri.
        </div>
      ) : (
        <>
          {/* Selected Santri Summary Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5">
              <div className="text-xs text-[var(--text-muted)]">Santri Dipilih</div>
              <div className="mt-1 font-bold text-base text-[var(--text-main)] truncate">
                {activeSantri.nama_lengkap}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                {activeSantri.kelas_kamar} · {activeSantri.nis}
              </div>
            </div>

            <div className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5">
              <div className="text-xs text-[var(--text-muted)]">Streak Shalat Wajib</div>
              <div className="mt-1 inline-flex items-center gap-1.5 text-2xl font-bold tabular-nums text-[#C9A24B]">
                <Flame className="w-5 h-5" aria-hidden="true" />
                <span>{activeRank?.streak ?? 0} hari</span>
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                Berturut-turut tanpa bolong
              </div>
            </div>

            <div className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5">
              <div className="text-xs text-[var(--text-muted)]">Konsistensi &amp; Poin</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[#16A34A] dark:text-[#4ADE80]">
                {activeRank?.persen_wajib ?? 0}%
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                {activeRank?.total_poin ?? 0} poin terkumpul
              </div>
            </div>
          </section>

          {/* Matrix Heatmap Calendar */}
          <section className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-[var(--text-main)]">
                Matriks Mutaba&apos;ah ({rangeDays} Hari)
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                <span><strong className="text-[#16A34A]">B</strong> Berjamaah</span>
                <span><strong className="text-[#2563EB]">M</strong> Munfarid</span>
                <span><strong className="text-[#D97706]">T</strong> Terlambat</span>
                <span><strong className="text-[#64748B]">U</strong> Udzur</span>
                <span><strong className="text-[#64748B]">–</strong> Tidak</span>
              </div>
            </div>

            <div className="overflow-x-auto -mx-5 px-5 sm:-mx-6 sm:px-6">
              <table className="w-full min-w-[560px] border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                    <th className="py-2.5 pr-4 text-left font-medium sticky left-0 bg-[var(--bg-card)]">
                      Ibadah
                    </th>
                    {dates.map((d) => {
                      const info = formatShortDay(d);
                      return (
                        <th key={d} className="py-2.5 px-1 text-center font-medium tabular-nums min-w-[38px]">
                          <div className="text-[10px]">{info.day}</div>
                          <div className="text-[var(--text-main)] font-semibold">{info.num}</div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {masterList.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-4 font-medium text-[var(--text-main)] whitespace-nowrap sticky left-0 bg-[var(--bg-card)]">
                        {m.nama_ibadah}
                      </td>
                      {dates.map((d) => {
                        const log = logLookup.get(`${activeSantri.id}-${m.id}-${d}`);
                        if (!log) {
                          return (
                            <td key={d} className="py-2 px-1 text-center">
                              <span
                                title={`${m.nama_ibadah} · ${formatDayMonth(d)}: Belum diisi`}
                                className="inline-flex w-7 h-7 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)] items-center justify-center text-[11px]"
                              >
                                ·
                              </span>
                            </td>
                          );
                        }
                        const meta = STATUS_META[log.status];
                        return (
                          <td key={d} className="py-2 px-1 text-center">
                            <span
                              title={`${m.nama_ibadah} · ${formatDayMonth(d)}: ${meta.label} (+${log.poin_diperoleh})`}
                              className={`inline-flex w-7 h-7 rounded-lg items-center justify-center font-bold text-[11px] ${meta.bgClass} ${meta.textClass}`}
                            >
                              {STATUS_SYMBOL[log.status]}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Detailed Log Table (Admin can delete) */}
          <section className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6">
            <h2 className="text-base font-bold text-[var(--text-main)] mb-4">
              Rincian Log Terbaru
            </h2>

            {recentLogsForActive.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                Belum ada log ibadah dalam rentang waktu ini.
              </p>
            ) : (
              <div className="overflow-x-auto -mx-5 px-5 sm:-mx-6 sm:px-6">
                <table className="w-full min-w-[600px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-left text-xs font-medium text-[var(--text-muted)]">
                      <th className="py-2.5 pr-3">Tanggal</th>
                      <th className="py-2.5 px-3">Ibadah</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Poin</th>
                      <th className="py-2.5 px-3">Catatan</th>
                      {isAdmin && <th className="py-2.5 pl-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {recentLogsForActive.slice(0, 30).map((l) => {
                      const m = masterMap.get(l.ibadah_id);
                      const meta = STATUS_META[l.status];
                      return (
                        <tr key={l.id} className="hover:bg-[var(--bg-subtle)]/50">
                          <td className="py-2.5 pr-3 text-xs tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                            {formatDayMonth(l.tanggal)}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-[var(--text-main)] whitespace-nowrap">
                            {m?.nama_ibadah || `ID ${l.ibadah_id}`}
                          </td>
                          <td className={`py-2.5 px-3 text-xs font-semibold whitespace-nowrap ${meta.textClass}`}>
                            {meta.label}
                          </td>
                          <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-[var(--text-main)]">
                            +{l.poin_diperoleh}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-[var(--text-muted)] max-w-[200px] truncate">
                            {l.catatan || '—'}
                          </td>
                          {isAdmin && (
                            <td className="py-2.5 pl-3 text-right">
                              <button
                                type="button"
                                disabled={deletingId === l.id}
                                onClick={() => handleDelete(l.id)}
                                className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg text-[var(--text-muted)] hover:text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer disabled:opacity-50"
                                aria-label={`Hapus log ${m?.nama_ibadah || ''}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
