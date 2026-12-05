import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '@/lib/enums';
import { escapeHtml } from '@/lib/format';
import type { OrderDetailDto } from '@/types/api';

function fmtMoney(n?: number | null): string {
  return `${Number(n || 0).toLocaleString('vi-VN')} đ`;
}

export function exportExcel(
  reportTitle: string,
  headers: string[],
  rows: Array<Array<string | number>>,
  filename = 'bao-cao-n11'
): void {
  const html =
    '\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">' +
    '<head><meta charset="UTF-8"><style>' +
    'table { border-collapse: collapse; font-family: Arial, sans-serif; font-size: 13px; }' +
    'th { background-color: #18181B; color: #FFFFFF; font-weight: bold; padding: 8px 12px; border: 1px solid #3F3F46; }' +
    'td { padding: 6px 12px; border: 1px solid #D4D4D8; }' +
    '.title { font-size: 16px; font-weight: bold; margin-bottom: 10px; }' +
    '</style></head><body>' +
    `<div class="title">${escapeHtml(reportTitle)}</div>` +
    `<div>Ngày xuất: ${escapeHtml(new Date().toLocaleString('vi-VN'))}</div><br/>` +
    '<table><thead><tr>' +
    headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('') +
    '</tr></thead><tbody>' +
    rows
      .map(
        (r) =>
          '<tr>' + r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('') + '</tr>'
      )
      .join('') +
    '</tbody></table></body></html>';

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportPDF(
  reportTitle: string,
  dateRangeText: string,
  kpis: Array<{ label: string; value: string }>,
  headers: string[],
  rows: Array<Array<string | number>>
): void {
  const area = document.getElementById('print-area');
  if (!area) return;

  const kpiHtml = kpis
    .map(
      (k) =>
        `<div class="print-kpi"><div style="font-size:11px;color:#52525B;">${escapeHtml(k.label)}</div>` +
        `<div style="font-size:16px;font-weight:700;margin-top:4px;">${escapeHtml(k.value)}</div></div>`
    )
    .join('');

  area.innerHTML =
    '<div class="print-header">' +
    '<div>' +
    '<div style="font-size:12px;font-weight:700;">CỬA HÀNG THỜI TRANG N11 STUDIO</div>' +
    `<div style="font-size:20px;font-weight:800;margin-top:4px;">${escapeHtml(reportTitle)}</div>` +
    `<div style="font-size:12px;color:#52525B;margin-top:2px;">Kỳ báo cáo: ${escapeHtml(dateRangeText)}</div>` +
    '</div>' +
    '<div style="text-align:right;font-size:12px;">' +
    '<div>ĐH Giao Thông Vận Tải - Nhóm 11</div>' +
    `<div>Ngày in: ${escapeHtml(new Date().toLocaleString('vi-VN'))}</div>` +
    '</div>' +
    '</div>' +
    (kpiHtml ? `<div class="print-kpis">${kpiHtml}</div>` : '') +
    '<table class="print-table"><thead><tr>' +
    headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('') +
    '</tr></thead><tbody>' +
    rows
      .map(
        (r) =>
          '<tr>' + r.map((c) => `<td>${escapeHtml(c)}</td>`).join('') + '</tr>'
      )
      .join('') +
    '</tbody></table>' +
    '<div class="print-sign">' +
    '<div><strong>Người lập báo cáo</strong><div style="margin-top:46px;font-size:12px;">(Ký, ghi rõ họ tên)</div></div>' +
    '<div><strong>Quản lý cửa hàng</strong><div style="margin-top:46px;font-size:12px;">(Ký, đóng dấu)</div></div>' +
    '</div>';

  window.print();
}

export function printInvoice(order: OrderDetailDto): void {
  const area = document.getElementById('print-area');
  if (!area || !order) return;

  const orderTime = order.thoiGianDatHang || order.createdAt || '';
  const rowsHtml = (order.items || [])
    .map((it, idx) => {
      const attr = [it.tenMau, it.tenKichThuoc].filter(Boolean).join(' / ');
      const skuText = it.maSku ? ` • SKU: ${escapeHtml(it.maSku)}` : '';
      return (
        '<tr>' +
        `<td>${idx + 1}</td>` +
        `<td><strong>${escapeHtml(it.tenSanPham || 'Sản phẩm')}</strong><br/><small>${escapeHtml(attr)}${skuText}</small></td>` +
        `<td style="text-align:center;">${it.soLuong}</td>` +
        `<td style="text-align:right;">${fmtMoney(it.donGia)}</td>` +
        `<td style="text-align:right;"><strong>${fmtMoney(it.thanhTien)}</strong></td>` +
        '</tr>'
      );
    })
    .join('');

  area.innerHTML =
    '<div class="print-header">' +
    '<div>' +
    '<div style="font-size:18px;font-weight:800;">N11 FASHION STUDIO</div>' +
    '<div style="font-size:12px;">Số 3 Cầu Giấy, Đống Đa, Hà Nội • Hotline: 0912 345 601</div>' +
    '</div>' +
    '<div style="text-align:right;">' +
    '<div style="font-size:17px;font-weight:800;">HÓA ĐƠN BÁN HÀNG</div>' +
    `<div style="font-size:13px;">Mã ĐH: <strong>${escapeHtml(order.maDonHang)}</strong></div>` +
    `<div style="font-size:12px;">Ngày đặt: ${escapeHtml(orderTime ? new Date(orderTime).toLocaleString('vi-VN') : '—')}</div>` +
    '</div>' +
    '</div>' +
    '<div style="margin-bottom:14px;line-height:1.6;">' +
    `<div><strong>Khách hàng / Người nhận:</strong> ${escapeHtml(order.tenNguoiNhan)} — SĐT: ${escapeHtml(order.soDienThoaiNguoiNhan)}</div>` +
    `<div><strong>Địa chỉ giao hàng:</strong> ${escapeHtml(order.diaChiGiaoHang)}</div>` +
    `<div><strong>Thanh toán:</strong> ${escapeHtml(PAYMENT_METHOD_LABELS[order.phuongThucThanhToan] || order.phuongThucThanhToan)} (${escapeHtml(PAYMENT_STATUS_LABELS[order.trangThaiThanhToan] || order.trangThaiThanhToan)})</div>` +
    `<div><strong>Trạng thái đơn:</strong> ${escapeHtml(ORDER_STATUS_LABELS[order.trangThaiMua] || order.trangThaiMua)}</div>` +
    '</div>' +
    '<table class="print-table">' +
    '<thead><tr><th>STT</th><th>Sản phẩm</th><th style="text-align:center;">SL</th><th style="text-align:right;">Đơn giá</th><th style="text-align:right;">Thành tiền</th></tr></thead>' +
    `<tbody>${rowsHtml}</tbody>` +
    '</table>' +
    '<div style="margin-top:14px;text-align:right;line-height:1.8;">' +
    `<div>Tạm tính: <strong>${fmtMoney(order.tamTinh)}</strong></div>` +
    `<div>Giảm giá khuyến mãi: <strong>-${fmtMoney(order.tienGiam)}</strong></div>` +
    `<div style="font-size:17px;">Tổng thanh toán: <strong style="color:#C2410C;">${fmtMoney(order.tongTien)}</strong></div>` +
    '</div>' +
    '<div class="print-sign">' +
    '<div><strong>Người mua hàng</strong><div style="margin-top:42px;font-size:12px;">(Ký, ghi rõ họ tên)</div></div>' +
    `<div><strong>Nhân viên bán hàng</strong><div style="margin-top:42px;font-size:12px;">${escapeHtml(order.tenNhanVien || 'Hệ thống')}</div></div>` +
    '</div>';

  window.print();
}
