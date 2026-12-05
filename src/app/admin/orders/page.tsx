'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { OrderStatusBadge, OrderStepper, PaymentStatusBadge } from '@/components/Badges';
import { EyeIcon, PrintIcon } from '@/components/Icons';
import { Modal } from '@/components/Modal';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, ordersApi } from '@/lib/api';
import {
  DEFAULT_VALID_NEXT_STATUSES,
  getNextStatusActionLabel,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '@/lib/enums';
import { printInvoice } from '@/lib/exporter';
import { formatDateTime, formatVND } from '@/lib/format';
import type { OrderDetailDto, OrderStatus, PaymentStatus } from '@/types/api';

export default function AdminOrdersPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<OrderDetailDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [debouncedKw, setDebouncedKw] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [payFilter, setPayFilter] = useState<PaymentStatus | ''>('');

  const [selectedOrder, setSelectedOrder] = useState<OrderDetailDto | null>(null);
  const [manualStatus, setManualStatus] = useState<OrderStatus>('da_dat');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedKw(keyword), 250);
    return () => clearTimeout(t);
  }, [keyword]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ordersApi.list({
        keyword: debouncedKw || undefined,
        trangThaiMua: statusFilter,
        trangThaiThanhToan: payFilter,
      });
      setOrders(res.data || []);
    } catch (err) {
      toast(getErrorMessage(err, 'Không tải được danh sách đơn hàng.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedKw, statusFilter, payFilter, toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openDetail = async (id: number) => {
    try {
      const res = await ordersApi.getById(id);
      setSelectedOrder(res.data);
      setManualStatus(res.data.trangThaiMua);
    } catch (err) {
      toast(getErrorMessage(err, 'Không tải được chi tiết đơn hàng.'), 'error');
    }
  };

  const handleUpdateStatus = async (orderId: number, nextStatus: OrderStatus) => {
    setUpdatingStatus(true);
    try {
      const res = await ordersApi.updateStatus(orderId, nextStatus);
      toast(res.message || 'Cập nhật trạng thái đơn hàng thành công!', 'success');
      setSelectedOrder(res.data);
      setManualStatus(res.data.trangThaiMua);
      await loadOrders();
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể cập nhật trạng thái đơn hàng.'), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const validNext = selectedOrder
    ? selectedOrder.validNextStatuses ?? DEFAULT_VALID_NEXT_STATUSES[selectedOrder.trangThaiMua]
    : [];

  return (
    <>
      <div className="dash-toolbar">
        <div className="dash-filters">
          <input
            type="search"
            className="form-control"
            style={{ width: 240 }}
            placeholder="Tìm mã ĐH, tên, SĐT..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <select
            className="form-control"
            style={{ width: 195 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
          >
            <option value="">Tất cả trạng thái đơn</option>
            <option value="da_dat">Đã đặt</option>
            <option value="dang_chuan_bi">Đang chuẩn bị</option>
            <option value="dang_giao_hang">Đang giao hàng</option>
            <option value="giao_hang_thanh_cong">Giao thành công</option>
            <option value="giao_hang_that_bai">Giao thất bại</option>
          </select>
          <select
            className="form-control"
            style={{ width: 185 }}
            value={payFilter}
            onChange={(e) => setPayFilter(e.target.value as PaymentStatus | '')}
          >
            <option value="">Tất cả thanh toán</option>
            <option value="chua_thanh_toan">Chưa thanh toán</option>
            <option value="da_thanh_toan">Đã thanh toán</option>
          </select>
        </div>
        <span className="text-muted fw-600">Tìm thấy {orders.length} đơn hàng</span>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã ĐH</th>
                <th>Người nhận</th>
                <th>Thời gian đặt</th>
                <th>Kênh</th>
                <th>Thanh toán</th>
                <th>Tổng tiền</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    <div className="spinner" />
                    Đang tải đơn hàng...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    Không tìm thấy đơn hàng.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <strong className="font-mono">{o.maDonHang}</strong>
                    </td>
                    <td>
                      <div>{o.tenNguoiNhan}</div>
                      <small className="text-muted">{o.soDienThoaiNguoiNhan}</small>
                    </td>
                    <td>{formatDateTime(o.thoiGianDatHang || o.createdAt)}</td>
                    <td>
                      <span className="badge badge-muted">
                        {o.loaiDon || (o.isPos ? 'POS' : 'Online')}
                      </span>
                    </td>
                    <td>
                      <div>
                        <PaymentStatusBadge status={o.trangThaiThanhToan} />
                      </div>
                      <small className="text-muted">
                        {PAYMENT_METHOD_LABELS[o.phuongThucThanhToan] || o.phuongThucThanhToan}
                      </small>
                    </td>
                    <td className="fw-700 text-accent">{formatVND(o.tongTien)}</td>
                    <td>
                      <OrderStatusBadge status={o.trangThaiMua} />
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openDetail(o.id)}
                      >
                        <EyeIcon /> Xử lý
                      </button>{' '}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="In hóa đơn"
                        onClick={() => printInvoice(o)}
                      >
                        <PrintIcon />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail & Status Workflow Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        title={selectedOrder ? `Chi tiết đơn hàng ${selectedOrder.maDonHang}` : ''}
        onClose={() => setSelectedOrder(null)}
        size="lg"
      >
        {selectedOrder ? (
          <>
            <div className="flex justify-between items-center flex-wrap gap-2 mb-3">
              <div className="flex items-center gap-2">
                <OrderStatusBadge status={selectedOrder.trangThaiMua} />
                <PaymentStatusBadge status={selectedOrder.trangThaiThanhToan} />
                <span className="badge badge-muted">
                  {selectedOrder.loaiDon || (selectedOrder.isPos ? 'POS' : 'Online')}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => printInvoice(selectedOrder)}
              >
                <PrintIcon /> In hóa đơn
              </button>
            </div>

            <OrderStepper status={selectedOrder.trangThaiMua} />

            <div
              className="form-row mb-3"
              style={{
                background: 'var(--bg-page)',
                padding: 12,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <div>
                  <strong>Người nhận:</strong> {selectedOrder.tenNguoiNhan}
                </div>
                <div>
                  <strong>SĐT:</strong> {selectedOrder.soDienThoaiNguoiNhan}
                </div>
                <div>
                  <strong>Địa chỉ:</strong> {selectedOrder.diaChiGiaoHang}
                </div>
              </div>
              <div>
                <div>
                  <strong>Thời gian đặt:</strong>{' '}
                  {formatDateTime(selectedOrder.thoiGianDatHang || selectedOrder.createdAt)}
                </div>
                <div>
                  <strong>Thanh toán:</strong>{' '}
                  {PAYMENT_METHOD_LABELS[selectedOrder.phuongThucThanhToan] ||
                    selectedOrder.phuongThucThanhToan}
                </div>
                <div>
                  <strong>Ghi chú:</strong> {selectedOrder.ghiChu || '—'}
                </div>
              </div>
            </div>

            <div className="table-wrap mb-3">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>SKU / Phân loại</th>
                    <th>SL</th>
                    <th className="text-right">Đơn giá</th>
                    <th className="text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedOrder.items || []).map((it, idx) => (
                    <tr key={it.id ?? idx}>
                      <td>
                        <strong>{it.tenSanPham}</strong>
                      </td>
                      <td>
                        {it.maSku ? <span className="font-mono">{it.maSku}</span> : null}
                        {it.maSku && (it.tenMau || it.tenKichThuoc) ? ' • ' : ''}
                        {[it.tenMau, it.tenKichThuoc].filter(Boolean).join('/')}
                      </td>
                      <td>{it.soLuong}</td>
                      <td className="text-right">{formatVND(it.donGia)}</td>
                      <td className="text-right fw-600">{formatVND(it.thanhTien)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="text-right mb-4">
              Tạm tính: {formatVND(selectedOrder.tamTinh)} • Giảm giá: -
              {formatVND(selectedOrder.tienGiam)} •{' '}
              <strong className="text-accent" style={{ fontSize: 16 }}>
                Tổng: {formatVND(selectedOrder.tongTien)}
              </strong>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
              <div className="fw-700 mb-2">Cập nhật trạng thái xử lý</div>
              <div className="flex gap-2 flex-wrap mb-3">
                {validNext.length === 0 ? (
                  <span className="text-muted">Đơn hàng đã hoàn tất quy trình.</span>
                ) : (
                  validNext.map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={updatingStatus}
                      className={`btn btn-sm ${
                        st === 'giao_hang_that_bai' ? 'btn-outline-danger' : 'btn-primary'
                      }`}
                      onClick={() => handleUpdateStatus(selectedOrder.id, st)}
                    >
                      {getNextStatusActionLabel(selectedOrder.trangThaiMua, st)}
                    </button>
                  ))
                )}
              </div>

              {validNext.length > 0 ? (
                <div className="flex items-center gap-2">
                  <select
                    className="form-control"
                    style={{ maxWidth: 240 }}
                    value={manualStatus}
                    onChange={(e) => setManualStatus(e.target.value as OrderStatus)}
                  >
                    {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((k) => (
                      <option key={k} value={k}>
                        {ORDER_STATUS_LABELS[k]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-dark btn-sm"
                    disabled={updatingStatus}
                    onClick={() => handleUpdateStatus(selectedOrder.id, manualStatus)}
                  >
                    Cập nhật trạng thái
                  </button>
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </Modal>
    </>
  );
}
