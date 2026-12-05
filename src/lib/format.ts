export function escapeHtml(str: unknown): string {
  return String(str === null || str === undefined ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatVND(amount?: number | null): string {
  return `${Number(amount || 0).toLocaleString('vi-VN')} ₫`;
}

export function formatDate(str?: string | null): string {
  if (!str) return '—';
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return String(str);
  return d.toLocaleDateString('vi-VN');
}

export function formatDateTime(str?: string | null): string {
  if (!str) return '—';
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return String(str);
  return d.toLocaleString('vi-VN');
}

export function renderQrSvg(seedText?: string): string {
  const s = String(seedText || 'VNPAY-N11');
  let hash = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    hash ^= s.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  const n = 21;
  let cells = '';
  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (isFinder(r, c)) continue;
      const bit = ((hash >>> ((r * 7 + c * 13) % 31)) ^ (r * 3 + c * 5)) & 1;
      if (bit) {
        cells += `<rect x="${c * 8 + 12}" y="${r * 8 + 12}" width="7.2" height="7.2" rx="1" fill="#0F172A"/>`;
      }
    }
  }
  const finder = (x: number, y: number) =>
    `<rect x="${x}" y="${y}" width="56" height="56" rx="6" fill="none" stroke="#0F172A" stroke-width="8"/>` +
    `<rect x="${x + 16}" y="${y + 16}" width="24" height="24" rx="3" fill="#C2410C"/>`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">` +
    `<rect width="192" height="192" fill="#FFFFFF"/>` +
    finder(12, 12) +
    finder(12 + (n - 7) * 8, 12) +
    finder(12, 12 + (n - 7) * 8) +
    cells +
    `</svg>`
  );
}

export function getPromotionValidity(km: {
  trangThai: string;
  ngayBatDau: string;
  ngayKetThuc: string;
}): { valid: boolean; reason: string } {
  if (km.trangThai !== 'hoat_dong') {
    return { valid: false, reason: 'Đã tạm ngừng' };
  }
  const today = new Date().toISOString().slice(0, 10);
  if (km.ngayBatDau && today < km.ngayBatDau.slice(0, 10)) {
    return { valid: false, reason: 'Chưa bắt đầu' };
  }
  if (km.ngayKetThuc && today > km.ngayKetThuc.slice(0, 10)) {
    return { valid: false, reason: 'Đã hết hạn' };
  }
  return { valid: true, reason: 'Đang áp dụng' };
}
