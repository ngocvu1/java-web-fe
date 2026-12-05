'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { OrderStatusBadge, OrderStepper, PaymentStatusBadge } from '@/components/Badges';
import { PrintIcon } from '@/components/Icons';
import { StorefrontLayout } from '@/components/StorefrontLayout';
import { VNPayModal } from '@/components/VNPayModal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, ordersApi } from '@/lib/api';
import { PAYMENT_METHOD_LABELS } from '@/lib/enums';
import { printInvoice } from '@/lib/exporter';
import { formatDateTime, formatVND } from '@/lib/format';
import type { OrderDetailDto, OrderStatus } from '@/types/api';

export default function CustomerOrdersPage() {
  const { user, loading: authLoading, openLogin } = useAuth();
  const { toast, confirm } = useToast();

  const [orders, setOrders] = useState<OrderDetailDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [qrOrder, setQrOrder] = useState<OrderDetailDto | null>(null);

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await ordersApi.list({ trangThaiMua: statusFilter });
      setOrders(res.data || []);
    } catch (err) {
      toast(getErrorMessage(err, 'Không tải được danh sách đơn hàng.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter, toast]);

  useEffect(() => {
    if (!authLoading) {
      loadOrders();
    }
  }, [authLoading, loadOrders]);

  const handleCancelOrder = (orderId: number, code: string) => {
    confirm({
      title: 'Hủy đơn hàng',
      message: `Bạn có chắc chắn muốn hủy đơn hàng ${code}? Tồn kho sẽ được hoàn lại tự động.`,
      confirmText: 'Hủy đơn',
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await ordersApi.cancel(orderId);
          toast(res.message || 'Đã hủy đơn hàng.', 'success');
          await loadOrders();
        } catch (err) {
          toast(getErrorMessage(err, 'Không thể hủy đơn hàng.'), 'error');
        }
      },
    });
  };

  return (
    <StorefrontLayout>
      {authLoading ? (
        <div className="card empty-state">
          <div className="spinner" />
          <p>Đang tải...</p>
        </div>
      ) : !user ? (
        <div className="card empty-state">
          <p>Vui lòng đăng nhập để xem lịch sử đơn hàng của bạn.</p>
          <button type="button" className="btn btn-primary" onClick={() => openLogin()}>
            Đăng nhập
          </button>
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 style={{ margin: 0 }}>Đơn hàng của tôi</h2>
              <div className="text-muted">Theo dõi trạng thái xử lý và lịch sử mua hàng</div>
            </div>
            <div className="flex gap-2">
              <select
                className="form-control"
                style={{ width: 210 }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
              >
                <option value="">Tất cả trạng thái</option>
                <option value="da_dat">Đã đặt</option>
                <option value="dang_chuan_bi">Đang chuẩn bị</option>
                <option value="dang_giao_hang">Đang giao hàng</option>
                <option value="giao_hang_thanh_cong">Giao thành công</option>
                <option value="giao_hang_that_bai">Giao thất bại / Hủy</option>
              </select>
              <Link href="/" className="btn btn-primary btn-sm">
                Tiếp tục mua hàng
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="card empty-state">
              <div className="spinner" />
              <p>Đang tải đơn hàng...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="card empty-state">
              <p>Không tìm thấy đơn hàng nào.</p>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="card mb-4">
                <div className="card-header flex-wrap">
                  <div className="flex items-center gap-3 flex-wrap">
                    <strong className="font-mono" style={{ fontSize: 15 }}>
                      {order.maDonHang}
                    </strong>
                    <OrderStatusBadge status={order.trangThaiMua} />
                    <PaymentStatusBadge status={order.trangThaiThanhToan} />
                    <span className="text-muted" style={{ fontSize: 12.5 }}>
                      {formatDateTime(order.thoiGianDatHang || order.createdAt)}
                    </span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {order.phuongThucThanhToan === 'qr_chuyen_khoan' &&
                    order.trangThaiThanhToan === 'chua_thanh_toan' &&
                    order.trangThaiMua !== 'giao_hang_that_bai' ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setQrOrder(order)}
                      >
                        Thanh toán QR
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => printInvoice(order)}
                    >
                      <PrintIcon /> In hóa đơn
                    </button>
                    {order.trangThaiMua === 'da_dat' ? (
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => handleCancelOrder(order.id, order.maDonHang)}
                      >
                        Hủy đơn hàng
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="card-body">
                  <OrderStepper status={order.trangThaiMua} />
                  <div className="text-secondary mb-3" style={{ fontSize: 13 }}>
                    <strong>Người nhận:</strong> {order.tenNguoiNhan} ({order.soDienThoaiNguoiNhan})
                    {' • '}
                    <strong>Địa chỉ:</strong> {order.diaChiGiaoHang}
                    {' • '}
                    <strong>Hình thức:</strong>{' '}
                    {PAYMENT_METHOD_LABELS[order.phuongThucThanhToan] || order.phuongThucThanhToan}
                  </div>

                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Sản phẩm</th>
                          <th>Phân loại</th>
                          <th>SL</th>
                          <th className="text-right">Đơn giá</th>
                          <th className="text-right">Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(order.items || []).map((it, idx) => (
                          <tr key={it.id ?? `${order.id}-${idx}`}>
                            <td>
                              <strong>{it.tenSanPham}</strong>
                            </td>
                            <td>
                              {[it.tenMau, it.tenKichThuoc].filter(Boolean).join(' / ') || '—'}
                            </td>
                            <td>{it.soLuong}</td>
                            <td className="text-right">{formatVND(it.donGia)}</td>
                            <td className="text-right fw-600">{formatVND(it.thanhTien)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="text-right mt-3">
                    {order.tienGiam > 0 ? (
                      <span className="text-muted" style={{ marginRight: 16 }}>
                        Giảm giá: -{formatVND(order.tienGiam)}
                      </span>
                    ) : null}
                    Tổng cộng:{' '}
                    <strong className="text-accent" style={{ fontSize: 17 }}>
                      {formatVND(order.tongTien)}
                    </strong>
                  </div>
                </div>
              </div>
            ))
          )}
        </>
      )}

      <VNPayModal
        order={qrOrder}
        onComplete={() => {
          setQrOrder(null);
          loadOrders();
        }}
        onClose={() => setQrOrder(null)}
      />
    </StorefrontLayout>
  );
}
