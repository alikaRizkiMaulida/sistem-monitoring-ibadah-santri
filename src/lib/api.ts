// Auth token is stored strictly in JS/React memory (never localStorage/sessionStorage).
let memoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

function extractErrorMessage(data: unknown, status: number): string {
  if (typeof data === 'object' && data !== null) {
    const obj = data as Record<string, unknown>;

    if (typeof obj.error === 'string' && obj.error.trim()) {
      return obj.error.trim();
    }

    // Format error standar Vercel / cloud gateway: { error: { code, message } }
    if (typeof obj.error === 'object' && obj.error !== null) {
      const nested = obj.error as Record<string, unknown>;
      const nestedMsg =
        typeof nested.message === 'string' && nested.message.trim()
          ? nested.message.trim()
          : '';
      const nestedCode =
        typeof nested.code === 'string' && nested.code.trim()
          ? nested.code.trim()
          : '';
      if (nestedMsg && nestedCode) {
        return `Server error (${nestedCode}): ${nestedMsg}`;
      }
      if (nestedMsg) return nestedMsg;
      if (nestedCode) return `Server error (${nestedCode}).`;
    }

    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message.trim();
    }
  }

  if (typeof data === 'string') {
    const trimmed = data.trim();
    if (trimmed && !trimmed.startsWith('<!doctype') && !trimmed.startsWith('<html')) {
      return trimmed.slice(0, 200);
    }
  }

  if (status === 405) {
    return 'Endpoint API tidak mengizinkan metode ini (405). Pastikan fungsi /api/index.js ikut ter-deploy di Vercel.';
  }
  if (status === 404) {
    return 'Endpoint API tidak ditemukan (404). Cek /api/health dan pastikan api/index.js ikut ter-deploy di Vercel.';
  }
  if (status >= 500) {
    return `Terjadi gangguan pada server API (${status}). Cek log fungsi di Vercel.`;
  }
  return `Permintaan gagal (${status}).`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    throw new ApiError(extractErrorMessage(data, res.status), res.status, data);
  }

  return data as T;
}

export async function downloadCsvExport(): Promise<void> {
  const headers: Record<string, string> = {};
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  const res = await fetch('/api/export/csv', { headers });
  if (!res.ok) {
    throw new Error('Gagal mengunduh berkas CSV.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mutabaah-ulul-albab-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
