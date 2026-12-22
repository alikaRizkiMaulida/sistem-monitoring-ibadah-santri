import { useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Clock,
  MessageCircle,
  Minus,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  KATEGORI_LABEL,
  STATUS_META,
  formatLongDate,
  formatShortDay,
  getRecentDates,
} from '../lib/format';
import type {
  IbadahStatus,
  LogIbadah,
  MasterIbadah,
  Santri,
  SantriRanking,
  User,
} from '../types';

interface ChecklistViewProps {
  user: User;
  santriList: Santri[];
  masterList: MasterIbadah[];
  logs: LogIbadah[];
  rankings: SantriRanking[];
  selectedDate: string;
  selectedKelas: string;
  selectedSantriId: number | null;
  kelasList: string[];
  savingKey: string | null;
  onSelectDate: (date: string) => void;
  onSelectKelas: (kelas: string) => void;
  onSelectSantri: (id: number) => void;
  onUpsertLog: (santriId: number, ibadahId: number, status: IbadahStatus, catatan?: string) => Promise<void>;
  onBulkWajibBerjamaah: (santriId: number) => Promise<void>;
  onOpenWaModal: (ranking: SantriRanking) => void;
}

const STATUS_OPTIONS: IbadahStatus[] = ['berjamaah', 'munfarid', 'terlambat', 'udzur', 'tidak'];

function StatusIcon({ status }: { status: IbadahStatus }) {
  switch (status) {
    case 'berjamaah':
      return <Users className="w-3.5 h-3.5" aria-hidden="true" />;
    case 'munfarid':
      return <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />;
    case 'terlambat':
      return <Clock className="w-3.5 h-3.5" aria-hidden="true" />;
    case 'udzur':
      return <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />;
    case 'tidak':
      return <Minus className="w-3.5 h-3.5" aria-hidden="true" />;
  }
}

export function ChecklistView({
  user,
  santriList,
  masterList,
  logs,
  rankings,
  selectedDate,
  selectedKelas,
  selectedSantriId,
  kelasList,
  savingKey,
  onSelectDate,
  onSelectKelas,
  onSelectSantri,
  onUpsertLog,
  onBulkWajibBerjamaah,
  onOpenWaModal,
}: ChecklistViewProps) {
  const isOrtu = user.role === 'ortu';
  const isReadOnly = user.role === 'kepsek';
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const recentDates = useMemo(() => getRecentDates(7), []);

  const filteredSantri = useMemo(() => {
    if (isOrtu || selectedKelas === 'semua') return santriList;
    return santriList.filter((s) => s.kelas_kamar === selectedKelas);
  }, [isOrtu, santriList, selectedKelas]);

  const activeSantri =
    filteredSantri.find((s) => s.id === selectedSantriId) || filteredSantri[0] || null;

  const logLookup = useMemo(() => {
    const map = new Map<string, LogIbadah>();
    for (const l of logs) {
      map.set(`${l.santri_id}-${l.ibadah_id}-${l.tanggal}`, l);
    }
    return map;
  }, [logs]);

  const activeDayStats = useMemo(() => {
    if (!activeSantri) return { done: 0, total: masterList.length, poin: 0 };
    let done = 0;
    let poin = 0;
    for (const m of masterList) {
      const l = logLookup.get(`${activeSantri.id}-${m.id}-${selectedDate}`);
      if (l) {
        if (l.status !== 'tidak') done++;
        poin += l.poin_diperoleh;
      }
    }
    return { done, total: masterList.length, poin };
  }, [activeSantri, masterList, logLookup, selectedDate]);

  const activeRanking = rankings.find((r) => r.santri_id === activeSantri?.id) || null;

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-main)]">
            {isOrtu ? 'Checklist Ibadah di Rumah' : 'Checklist Harian Cepat'}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            {formatLongDate(selectedDate)}
            {isOrtu ? ' · Tersinkron otomatis dengan Pembina' : ''}
          </p>
        </div>

        <input
          type="date"
          value={selectedDate}
          onChange={(e) => e.target.value && onSelectDate(e.target.value)}
          aria-label="Pilih tanggal mutaba'ah"
          className="min-h-[42px] px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] text-sm text-[var(--text-main)] tabular-nums self-start sm:self-auto"
        />
      </div>

      {/* Horizontal 7-Day Date Scroller */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {recentDates.map((d) => {
          const info = formatShortDay(d);
          const active = d === selectedDate;
          return (
            <button
              key={d}
              type="button"
              onClick={() => onSelectDate(d)}
              className={`min-h-[58px] min-w-[54px] flex-1 max-w-[96px] rounded-xl border flex flex-col items-center justify-center transition-colors cursor-pointer shrink-0 ${
                active
                  ? 'bg-[#2F5D7C] text-white border-[#2F5D7C]'
                  : 'bg-[var(--bg-card)] text-[var(--text-main)] border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <span className={`text-[11px] font-medium ${active ? 'text-slate-200' : 'text-[var(--text-muted)]'}`}>
                {info.day}
              </span>
              <span className="text-base font-bold tabular-nums mt-0.5">{info.num}</span>
            </button>
          );
        })}
      </div>

      {/* Kelas Filter & Santri Selector */}
      {!isOrtu && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => onSelectKelas('semua')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedKelas === 'semua'
                ? 'bg-[#1E3A52] text-white border-[#1E3A52] dark:bg-[#5B92B8] dark:border-[#5B92B8]'
                : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-main)]'
            }`}
          >
            Semua Kelas
          </button>
          {kelasList.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onSelectKelas(k)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedKelas === k
                  ? 'bg-[#1E3A52] text-white border-[#1E3A52] dark:bg-[#5B92B8] dark:border-[#5B92B8]'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-main)]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      )}

      {/* Horizontal Santri Strip */}
      {filteredSantri.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSantri.map((s) => {
            const active = activeSantri?.id === s.id;
            const loggedCount = masterList.filter((m) =>
              logLookup.has(`${s.id}-${m.id}-${selectedDate}`)
            ).length;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSantri(s.id)}
                className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer min-h-[72px] ${
                  active
                    ? 'bg-[#2F5D7C]/8 dark:bg-[#5B92B8]/15 border-[#2F5D7C] dark:border-[#5B92B8]'
                    : 'bg-[var(--bg-card)] border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[var(--text-main)] truncate">
                      {s.nama_lengkap}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
                      {s.kelas_kamar} · {s.nis}
                    </div>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-[#2F5D7C] dark:text-[#7FB3D5] shrink-0">
                    {loggedCount}/{masterList.length}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Santri Checklist Sheet */}
      {!activeSantri ? (
        <div className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
          Belum ada data santri pada kelas ini.
        </div>
      ) : (
        <section className="bg-[var(--bg-card)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
          {/* Active Header & Quick Action */}
          <div className="p-5 sm:p-6 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[var(--text-main)]">
                {activeSantri.nama_lengkap}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5 tabular-nums">
                {activeSantri.kelas_kamar} · {activeDayStats.done}/{activeDayStats.total} tercatat ·{' '}
                <strong className="text-[var(--text-main)]">{activeDayStats.poin} poin</strong> hari ini
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isReadOnly && (
                <button
                  type="button"
                  disabled={savingKey === `bulk-${activeSantri.id}-${selectedDate}`}
                  onClick={() => onBulkWajibBerjamaah(activeSantri.id)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>Semua Shalat Wajib Berjamaah</span>
                </button>
              )}

              {activeRanking && !isOrtu && (
                <button
                  type="button"
                  onClick={() => onOpenWaModal(activeRanking)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#2F5D7C] text-[#2F5D7C] dark:text-[#7FB3D5] dark:border-[#5B92B8] hover:bg-[#2F5D7C]/10 font-medium text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Kirim Laporan WA Ortu</span>
                </button>
              )}
            </div>
          </div>

          {isReadOnly && (
            <div className="px-5 sm:px-6 py-3 bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
              Mode pratinjau Kepala Sekolah (hanya baca). Perubahan checklist dilakukan oleh Guru/Pembina atau Orang Tua.
            </div>
          )}

          {/* Worship Item Rows */}
          <div className="divide-y divide-[var(--border-hairline)]">
            {masterList.map((item) => {
              const key = `${activeSantri.id}-${item.id}-${selectedDate}`;
              const current = logLookup.get(key);
              const isSaving = savingKey === key;
              const draftNote = noteDrafts[key] !== undefined ? noteDrafts[key] : current?.catatan || '';

              return (
                <div key={item.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="font-semibold text-sm sm:text-base text-[var(--text-main)]">
                        {item.nama_ibadah}
                      </span>
                      <span className="ml-2 text-xs text-[var(--text-muted)]">
                        {KATEGORI_LABEL[item.kategori]} · Maks {item.bobot_poin} poin
                      </span>
                    </div>
                    <div className="text-xs font-semibold tabular-nums">
                      {isSaving ? (
                        <span className="text-[var(--text-muted)]">Menyimpan...</span>
                      ) : current ? (
                        <span className={STATUS_META[current.status].textClass}>
                          <Check className="w-3.5 h-3.5 inline mr-0.5" aria-hidden="true" />
                          {STATUS_META[current.status].label} · +{current.poin_diperoleh}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">Belum diisi</span>
                      )}
                    </div>
                  </div>

                  {/* 5-State Mobile-First Tap Buttons */}
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {STATUS_OPTIONS.map((status) => {
                      const meta = STATUS_META[status];
                      const active = current?.status === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          disabled={isReadOnly || isSaving}
                          onClick={() => onUpsertLog(activeSantri.id, item.id, status, draftNote)}
                          className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap ${
                            active
                              ? meta.activeClass
                              : 'bg-[var(--bg-body)] border-[var(--border-hairline)] text-[var(--text-main)] hover:bg-[var(--bg-subtle)]'
                          }`}
                        >
                          <StatusIcon status={status} />
                          <span>{meta.short}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Inline Note Input */}
                  {!isReadOnly && (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draftNote}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        onBlur={() => {
                          if (current && draftNote !== (current.catatan || '')) {
                            onUpsertLog(activeSantri.id, item.id, current.status, draftNote);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && current) {
                            e.currentTarget.blur();
                          }
                        }}
                        placeholder="Catatan opsional (mis. Juz 30 hal. 4, imam musholla)"
                        className="w-full min-h-[38px] px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-body)] text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
                      />
                    </div>
                  )}
                  {isReadOnly && current?.catatan && (
                    <p className="text-xs text-[var(--text-muted)]">Catatan: {current.catatan}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
