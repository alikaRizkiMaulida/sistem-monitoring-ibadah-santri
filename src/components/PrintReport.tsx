import { KATEGORI_LABEL, formatDayMonth, formatLongDate, todayWib } from '../lib/format';
import type { StatsResponse, User } from '../types';

interface PrintReportProps {
  user: User;
  stats: StatsResponse | null;
}

export function PrintReport({ user, stats }: PrintReportProps) {
  if (!stats) return null;

  return (
    <div className="hidden print-only print-sheet text-slate-900">
      {/* Formal Kop Surat */}
      <div className="text-center border-b-2 border-[#1E3A52] pb-4 mb-6">
        <div className="font-arabic text-xl text-[#1E3A52] mb-1" dir="rtl">
          بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[#1E3A52]">
          YAYASAN ADRIKMA ULUL ALBAB
        </h1>
        <p className="text-sm font-semibold text-slate-700 mt-0.5">
          TPQ &amp; Pesantren Ulul Albab · Cileungsi — Bogor
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Laporan Resmi Mutaba&apos;ah Yaumiyah (Monitoring Ibadah Santri)
        </p>
      </div>

      {/* Metadata */}
      <div className="grid grid-cols-2 gap-2 text-xs mb-6">
        <div>
          <span className="text-slate-500">Periode Laporan: </span>
          <strong>
            {formatDayMonth(stats.range.start_date)} – {formatDayMonth(stats.range.end_date)} ({stats.range.days} hari)
          </strong>
        </div>
        <div className="text-right">
          <span className="text-slate-500">Tanggal Cetak: </span>
          <strong>{formatLongDate(todayWib())}</strong>
        </div>
        <div>
          <span className="text-slate-500">Rata-rata Shalat Wajib: </span>
          <strong>{stats.overview.rata_disiplin_wajib}%</strong>
        </div>
        <div className="text-right">
          <span className="text-slate-500">Dicetak Oleh: </span>
          <strong>{user.nama_lengkap}</strong>
        </div>
      </div>

      {/* Ringkasan Kategori */}
      <h2 className="text-sm font-bold text-[#1E3A52] mb-2">I. Ringkasan per Kategori Ibadah</h2>
      <table className="w-full border-collapse text-xs mb-6">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-3 py-2 text-left">Kategori</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Berjamaah</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Munfarid</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Terlambat</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Udzur</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Tidak</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Konsistensi</th>
          </tr>
        </thead>
        <tbody>
          {stats.kategori.map((k) => (
            <tr key={k.kategori}>
              <td className="border border-slate-300 px-3 py-1.5 font-medium">
                {KATEGORI_LABEL[k.kategori]}
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-right tabular-nums">{k.berjamaah}</td>
              <td className="border border-slate-300 px-3 py-1.5 text-right tabular-nums">{k.munfarid}</td>
              <td className="border border-slate-300 px-3 py-1.5 text-right tabular-nums">{k.terlambat}</td>
              <td className="border border-slate-300 px-3 py-1.5 text-right tabular-nums">{k.udzur}</td>
              <td className="border border-slate-300 px-3 py-1.5 text-right tabular-nums">{k.tidak}</td>
              <td className="border border-slate-300 px-3 py-1.5 text-right font-semibold tabular-nums">
                {k.persentase}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Rapor Per Santri */}
      <h2 className="text-sm font-bold text-[#1E3A52] mb-2">II. Rekapitulasi Ibadah &amp; Streak Santri</h2>
      <table className="w-full border-collapse text-xs mb-10">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-2 py-2 text-center">No</th>
            <th className="border border-slate-300 px-3 py-2 text-left">NIS</th>
            <th className="border border-slate-300 px-3 py-2 text-left">Nama Santri</th>
            <th className="border border-slate-300 px-3 py-2 text-left">Kelas / Kamar</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Shalat Wajib</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Streak</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Poin</th>
          </tr>
        </thead>
        <tbody>
          {stats.santri_ranking.map((r, i) => (
            <tr key={r.santri_id}>
              <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">{i + 1}</td>
              <td className="border border-slate-300 px-3 py-1.5 tabular-nums">{r.nis}</td>
              <td className="border border-slate-300 px-3 py-1.5 font-medium">{r.nama_lengkap}</td>
              <td className="border border-slate-300 px-3 py-1.5">{r.kelas_kamar}</td>
              <td className="border border-slate-300 px-3 py-1.5 text-right tabular-nums">{r.persen_wajib}%</td>
              <td className="border border-slate-300 px-3 py-1.5 text-right tabular-nums">{r.streak} hr</td>
              <td className="border border-slate-300 px-3 py-1.5 text-right font-semibold tabular-nums">
                {r.total_poin}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Signature Lines */}
      <div className="grid grid-cols-2 gap-12 text-xs text-center mt-12">
        <div>
          <p className="mb-16">Mengetahui,<br />Kepala Sekolah / Pimpinan TPQ</p>
          <p className="font-semibold underline">KH. Ridwan Kamiluddin</p>
        </div>
        <div>
          <p className="mb-16">Cileungsi, {formatLongDate(todayWib())}<br />Pembina / Wali Kelas</p>
          <p className="font-semibold underline">{user.nama_lengkap}</p>
        </div>
      </div>
    </div>
  );
}
