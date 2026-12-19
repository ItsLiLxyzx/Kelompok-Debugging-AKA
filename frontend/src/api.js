const rawApiBase = (import.meta.env.VITE_API_BASE || '').trim();
const API_BASE = rawApiBase.replace(/\/+$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request gagal (${res.status})`);
  }
  return data;
}

export const api = {
  getStatus: () => request('/api/status'),

  loadDataset: (payload) =>
    request('/api/dataset/load', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  uploadDataset: (file, maxRows, field = 'price') => {
    const fd = new FormData();
    fd.append('file', file);
    if (maxRows !== undefined && maxRows !== '') fd.append('maxRows', String(maxRows));
    fd.append('field', field);
    return request('/api/dataset/upload', {
      method: 'POST',
      body: fd,
    });
  },

  search: (payload) =>
    request('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  runSearchBenchmark: (payload) =>
    request('/api/benchmark/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  runSortBenchmark: (payload) =>
    request('/api/benchmark/sort', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  getProducts: ({ sortBy = 'price', order = 'asc', page = 1, limit = 15, minReviews = 0 } = {}) => {
    const params = new URLSearchParams({
      sortBy,
      order,
      page: String(page),
      limit: String(limit),
      minReviews: String(minReviews || 0),
    });
    return request(`/api/products?${params.toString()}`);
  },
};

export function formatNumber(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '-';
  return Number(n).toLocaleString('id-ID');
}

export function formatPrice(p) {
  if (p === null || p === undefined || Number.isNaN(Number(p))) return '-';
  return `$${Number(p).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function exportToCSV(filename, headers, rows) {
  const escape = (v) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
