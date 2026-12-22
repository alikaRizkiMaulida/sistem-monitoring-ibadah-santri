import type { IbadahKategori, IbadahStatus, SantriRanking, UserRole } from '../types';

export function todayWib(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getRecentDates(count: number): string[] {
  const dates: string[] = [];
  const base = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setUTCDate(d.getUTCDate() - i);
    dates.push(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(d)
    );
  }
  return dates;
}

export function formatShortDay(ymd: string): { day: string; num: string; full: string } {
  const d = new Date(`${ymd}T12:00:00Z`);
  const day = new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(d);
  const num = new Intl.DateTimeFormat('id-ID', { day: '2-digit' }).format(d);
  const full = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
  return { day, num, full };
}

export function formatLongDate(ymd: string): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function formatDayMonth(ymd: string): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(d);
}

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Admin Yayasan',
  guru: 'Guru / Pembina',
  kepsek: 'Kepala Sekolah',
  ortu: 'Orang Tua / Wali',
};

export const KATEGORI_LABEL: Record<IbadahKategori, string> = {
  wajib: 'Shalat Wajib',
  sunnah: 'Sunnah & Dzikir',
  tilawah: "Tilawah Al-Qur'an",
  adab: 'Adab Harian',
};

export const STATUS_META: Record<
  IbadahStatus,
  {
    label: string;
    short: string;
    color: string;
    bgClass: string;
    activeClass: string;
    textClass: string;
  }
> = {
  berjamaah: {
    label: 'Berjamaah',
    short: 'Berjamaah',
    color: '#16A34A',
    bgClass: 'bg-[#16A34A]/10 dark:bg-[#22C55E]/15',
    activeClass: 'bg-[#16A34A] text-white border-[#16A34A]',
    textClass: 'text-[#15803D] dark:text-[#4ADE80]',
  },
  munfarid: {
    label: 'Munfarid',
    short: 'Munfarid',
    color: '#2563EB',
    bgClass: 'bg-[#2563EB]/10 dark:bg-[#60A5FA]/15',
    activeClass: 'bg-[#2563EB] text-white border-[#2563EB]',
    textClass: 'text-[#1D4ED8] dark:text-[#60A5FA]',
  },
  terlambat: {
    label: 'Terlambat',
    short: 'Terlambat',
    color: '#D97706',
    bgClass: 'bg-[#D97706]/10 dark:bg-[#F59E0B]/15',
    activeClass: 'bg-[#D97706] text-white border-[#D97706]',
    textClass: 'text-[#B45309] dark:text-[#FBBF24]',
  },
  udzur: {
    label: 'Udzur',
    short: 'Udzur',
    color: '#64748B',
    bgClass: 'bg-[#64748B]/12 dark:bg-[#94A3B8]/15',
    activeClass: 'bg-[#475569] text-white border-[#475569]',
    textClass: 'text-[#475569] dark:text-[#CBD5E1]',
  },
  tidak: {
    label: 'Tidak',
    short: 'Tidak',
    color: '#64748B',
    bgClass: 'bg-[#64748B]/8 dark:bg-[#94A3B8]/10',
    activeClass: 'bg-[#64748B] text-white border-[#64748B]',
    textClass: 'text-[#64748B] dark:text-[#94A3B8]',
  },
};

export function sanitizeWaPhone(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export function buildWeeklyWaMessage(
  ranking: SantriRanking,
  rangeStart: string,
  rangeEnd: string,
  catatanPembina: string
): string {
  return [
    "Assalamu'alaikum Wr. Wb.",
    `Yth. ${ranking.nama_wali},`,
    '',
    `Berikut laporan pekanan *Mutaba'ah Yaumiyah* ananda di *TPQ / Pesantren Ulul Albab* (Cileungsi, Bogor):`,
    '',
    `• Nama Santri: *${ranking.nama_lengkap}*`,
    `• Kelas / Kamar: ${ranking.kelas_kamar}`,
    `• Periode: ${formatDayMonth(rangeStart)} – ${formatDayMonth(rangeEnd)}`,
    `• Kedisiplinan Shalat Wajib: *${ranking.persen_wajib}%* (${ranking.wajib_berjamaah}x berjamaah)`,
    `• Total Poin Pekan Ini: *${ranking.total_poin} poin*`,
    `• Streak Konsistensi: *${ranking.streak} hari* berturut-turut`,
    `• Tilawah Al-Qur'an: ${ranking.tilawah_hari} hari aktif`,
    '',
    `Catatan Pembina:`,
    catatanPembina.trim() ||
      'Alhamdulillah, terus jaga semangat ibadah dan shalat berjamaah di rumah maupun di pesantren.',
    '',
    "Jazakumullahu khairan katsiran. Wassalamu'alaikum Wr. Wb.",
    '— Pembina Ulul Albab',
  ].join('\n');
}

export function buildSafeWaUrl(phoneRaw: string, message: string): string {
  const phone = sanitizeWaPhone(phoneRaw);
  if (!phone) return '';
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
