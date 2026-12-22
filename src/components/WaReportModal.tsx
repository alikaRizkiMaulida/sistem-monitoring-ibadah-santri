import { useState } from 'react';
import { Copy, Check, ExternalLink, X } from 'lucide-react';
import { buildSafeWaUrl, buildWeeklyWaMessage } from '../lib/format';
import type { SantriRanking } from '../types';

interface WaReportModalProps {
  ranking: SantriRanking;
  rangeStart: string;
  rangeEnd: string;
  onClose: () => void;
}

export function WaReportModal({ ranking, rangeStart, rangeEnd, onClose }: WaReportModalProps) {
  const [catatan, setCatatan] = useState(
    ranking.streak >= 5
      ? 'MasyaAllah, konsistensi shalat dan tilawah ananda sangat baik pekan ini. Mohon terus didampingi di rumah.'
      : 'Alhamdulillah ada kemajuan yang baik. Mohon bantuan ayah/bunda untuk mengingatkan shalat Subuh tepat waktu dan dzikir pagi.'
  );
  const [copied, setCopied] = useState(false);

  const message = buildWeeklyWaMessage(ranking, rangeStart, rangeEnd, catatan);
  const waUrl = buildSafeWaUrl(ranking.no_wa_wali, message);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-[var(--bg-card)] text-[var(--text-main)] border border-[var(--border-hairline)] rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 id="wa-modal-title" className="text-base font-bold truncate">
              Laporan Pekanan WhatsApp
            </h3>
            <p className="text-xs text-[var(--text-muted)] truncate">
              {ranking.nama_wali} · {ranking.no_wa_wali || 'Nomor WA belum diisi'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
            aria-label="Tutup jendela"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          <div>
            <label htmlFor="wa-catatan" className="block text-xs font-medium text-[var(--text-main)] mb-1.5">
              Apresiasi / Saran Pembina
            </label>
            <textarea
              id="wa-catatan"
              rows={3}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full p-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] text-sm text-[var(--text-main)]"
            />
          </div>

          <div>
            <div className="text-xs font-medium text-[var(--text-muted)] mb-1.5">Pratinjau Pesan</div>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--text-main)]">
              {message}
            </pre>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-body)] hover:bg-[var(--bg-subtle)] text-sm font-medium cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#16A34A]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Disalin' : 'Salin Pesan'}</span>
          </button>

          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors"
            >
              <span>Buka WhatsApp</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <span className="text-xs text-[#D97706]">Lengkapi nomor WA wali di Kelola Data.</span>
          )}
        </div>
      </div>
    </div>
  );
}
