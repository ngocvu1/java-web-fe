'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ProductImage } from '@/components/ProductImage';
import { StorefrontLayout } from '@/components/StorefrontLayout';
import { VNPayModal } from '@/components/VNPayModal';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, ordersApi, promotionsApi } from '@/lib/api';
import { formatVND } from '@/lib/format';
import type {
  ApplyPromotionResponse,
  OrderDetailDto,
  PaymentMethod,
  PromotionDto,
} from '@/types/api';

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: authLoading, openLogin } = useAuth();
  const { cart, refreshCart } = useCart();
  const { toast } = useToast();

  const [tenNguoiNhan, setTenNguoiNhan] = useState('');
  const [soDienThoai, setSoDienThoai] = useState('');
  const [diaChi, setDiaChi] = useState('');
  const [ghiChu, setGhiChu] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('tien_mat');

  const [activePromos, setActivePromos] = useState<PromotionDto[]>([]);
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<ApplyPromotionResponse | null>(null);
  const [applyingPromo, setApplyingPromo] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [pendingQrOrder, setPendingQrOrder] = useState<OrderDetailDto | null>(null);

  useEffect(() => {
    if (user) {
      setTenNguoiNhan((prev) => prev || user.hoTen || '');
      setSoDienThoai((prev) => prev || user.soDienThoai || '');
      setDiaChi((prev) => prev || user.diaChi || '');
    }
  }, [user]);

  useEffect(() => {
    promotionsApi
      .listActive()
      .then((res) => setActivePromos(res.data || []))
      .catch(() => setActivePromos([]));
  }, []);

  const handleFillDefault = () => {
    if (!user) return;
    setTenNguoiNhan(user.hoTen || '');
    setSoDienThoai(user.soDienThoai || '');
    setDiaChi(user.diaChi || '');
    toast('Đã điền thông tin giao hàng từ hồ sơ tài khoản.', 'info');
  };

  const handleApplyPromo = async (codeOverride?: string) => {
    const code = (codeOverride ?? promoCode).trim();
    if (!code) {
      setAppliedPromo(null);
      return;
    }
    setApplyingPromo(true);
    try {
      const res = await promotionsApi.apply(code, cart.subtotal);
      setPromoCode(res.data.maKhuyenMai);
      setAppliedPromo(res.data);
      toast(res.message || `Áp dụng mã ${res.data.maKhuyenMai} thành công!`, 'success');
    } catch (err) {
      setAppliedPromo(null);
      toast(getErrorMessage(err, 'Mã khuyến mãi không hợp lệ.'), 'error');
    } finally {
      setApplyingPromo(false);
    }
  };

  const discount = appliedPromo?.giamGia || 0;
  const finalTotal = Math.max(0, cart.subtotal - discount);

  const handleSubmitOrder = async () => {
    if (!tenNguoiNhan.trim() || !soDienThoai.trim() || !diaChi.trim()) {
      toast('Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ giao hàng.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await ordersApi.create({
        tenNguoiNhan: tenNguoiNhan.trim(),
        soDienThoaiNguoiNhan: soDienThoai.trim(),
        diaChiGiaoHang: diaChi.trim(),
        ghiChu: ghiChu.trim() || undefined,
        phuongThucThanhToan: paymentMethod,
        maKhuyenMai: appliedPromo?.maKhuyenMai || undefined,
      });

      const created = res.data;
      await refreshCart();

      if (paymentMethod === 'qr_chuyen_khoan') {
        setPendingQrOrder(created);
      } else {
        toast(res.message || 'Đặt hàng thành công!', 'success');
        router.push('/orders');
      }
    } catch (err) {
      toast(getErrorMessage(err, 'Đặt hàng thất bại.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StorefrontLayout>
      {authLoading ? (
        <div className="card empty-state">
          <div className="spinner" />
          <p>Đang kiểm tra tài khoản...</p>
        </div>
      ) : !user ? (
        <div className="card empty-state">
          <p>Vui lòng đăng nhập để tiến hành đặt hàng.</p>
          <button type="button" className="btn btn-primary" onClick={() => openLogin()}>
            Đăng nhập
          </button>
        </div>
      ) : cart.items.length === 0 && !pendingQrOrder ? (
        <div className="card empty-state">
          <h3>Giỏ hàng đang trống</h3>
          <p>Hãy chọn thêm sản phẩm vào giỏ hàng trước khi đặt hàng.</p>
          <Link href="/" className="btn btn-primary">
            Quay lại mua sắm
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between flex-wrap gap-2">
            <h2 style={{ margin: 0 }}>Đặt hàng &amp; Thanh toán</h2>
            <Link href="/" className="btn btn-secondary btn-sm">
              ← Tiếp tục mua sắm
            </Link>
          </div>

          <div className="checkout-grid">
            <div>
              <div className="card mb-4">
                <div className="card-header">
                  <h3 className="card-title">1. Thông tin giao hàng</h3>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleFillDefault}
                  >
                    Dùng địa chỉ tài khoản
                  </button>
                </div>
                <div className="card-body">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">
                        Tên người nhận <span className="req">*</span>
                      </label>
                      <input
                        className="form-control"
                        value={tenNguoiNhan}
                        onChange={(e) => setTenNguoiNhan(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">
                        Số điện thoại <span className="req">*</span>
                      </label>
                      <input
                        className="form-control"
                        value={soDienThoai}
                        onChange={(e) => setSoDienThoai(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Địa chỉ giao hàng <span className="req">*</span>
                    </label>
                    <input
                      className="form-control"
                      placeholder="Nhập địa chỉ nhận hàng chi tiết"
                      value={diaChi}
                      onChange={(e) => setDiaChi(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Ghi chú đơn hàng</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      placeholder="VD: Giao giờ hành chính, gọi trước khi giao..."
                      value={ghiChu}
                      onChange={(e) => setGhiChu(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">2. Phương thức thanh toán</h3>
                </div>
                <div className="card-body">
                  <label
                    className={`payment-option-card${paymentMethod === 'tien_mat' ? ' active' : ''}`}
                    onClick={() => setPaymentMethod('tien_mat')}
                  >
                    <input
                      type="radio"
                      name="co-payment"
                      checked={paymentMethod === 'tien_mat'}
                      onChange={() => setPaymentMethod('tien_mat')}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <strong>Thanh toán tiền mặt khi nhận hàng (COD)</strong>
                      <div className="text-muted" style={{ fontSize: 12.5 }}>
                        Kiểm tra hàng trước khi thanh toán cho đơn vị vận chuyển.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`payment-option-card${paymentMethod === 'qr_chuyen_khoan' ? ' active' : ''}`}
                    onClick={() => setPaymentMethod('qr_chuyen_khoan')}
                  >
                    <input
                      type="radio"
                      name="co-payment"
                      checked={paymentMethod === 'qr_chuyen_khoan'}
                      onChange={() => setPaymentMethod('qr_chuyen_khoan')}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <strong>Thanh toán QR Chuyển khoản (Cổng VNPay)</strong>
                      <div className="text-muted" style={{ fontSize: 12.5 }}>
                        Quét mã QR xác nhận thanh toán trực tuyến tức thì.
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">3. Tổng hợp đơn hàng ({cart.totalQuantity} SP)</h3>
              </div>
              <div className="card-body">
                {cart.items.map((it) => (
                  <div
                    key={it.id}
                    className="flex justify-between items-center mb-3"
                    style={{ gap: 10 }}
                  >
                    <div className="flex items-center gap-2" style={{ minWidth: 0 }}>
                      <ProductImage
                        src={it.hinhAnh}
                        alt={it.tenSanPham}
                        productName={it.tenSanPham}
                        productCode={it.maSanPham}
                        colorHex={it.maMau}
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          objectFit: 'cover',
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div className="fw-600" style={{ fontSize: 13 }}>
                          {it.tenSanPham}
                        </div>
                        <div className="text-muted" style={{ fontSize: 12 }}>
                          {it.tenMau} / {it.tenKichThuoc} × {it.soLuong}
                        </div>
                      </div>
                    </div>
                    <div className="fw-600">{formatVND(it.thanhTien)}</div>
                  </div>
                ))}

                <div
                  style={{
                    borderTop: '1px solid var(--border)',
                    paddingTop: 14,
                    marginTop: 10,
                  }}
                >
                  <label className="form-label">Mã khuyến mãi</label>
                  <div className="flex gap-2 mb-2 mt-2">
                    <input
                      className="form-control"
                      placeholder="Nhập mã (VD: NEWUSER15)"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={applyingPromo}
                      onClick={() => handleApplyPromo()}
                    >
                      {applyingPromo ? '...' : 'Áp dụng'}
                    </button>
                  </div>

                  {activePromos.length > 0 ? (
                    <div className="flex gap-2 mb-3 flex-wrap">
                      {activePromos.map((km) => (
                        <button
                          key={km.id}
                          type="button"
                          className="badge badge-accent"
                          style={{ cursor: 'pointer' }}
                          onClick={() => {
                            setPromoCode(km.maKhuyenMai);
                            handleApplyPromo(km.maKhuyenMai);
                          }}
                        >
                          {km.maKhuyenMai} (-{km.phanTramKhuyenMai}%)
                        </button>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex justify-between mb-2">
                    <span>Tạm tính:</span>
                    <span>{formatVND(cart.subtotal)}</span>
                  </div>
                  <div className="flex justify-between mb-2">
                    <span>Giảm giá:</span>
                    <span className="text-success fw-600">-{formatVND(discount)}</span>
                  </div>
                  <div
                    className="flex justify-between mb-4"
                    style={{
                      fontSize: 18,
                      fontWeight: 800,
                      borderTop: '1px solid var(--border)',
                      paddingTop: 10,
                    }}
                  >
                    <span>Tổng thanh toán:</span>
                    <span className="text-accent">{formatVND(finalTotal)}</span>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    style={{ width: '100%' }}
                    disabled={submitting}
                    onClick={handleSubmitOrder}
                  >
                    {submitting ? 'Đang tạo đơn hàng...' : 'Xác nhận đặt hàng'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <VNPayModal
        order={pendingQrOrder}
        onComplete={() => {
          setPendingQrOrder(null);
          router.push('/orders');
        }}
        onClose={() => {
          setPendingQrOrder(null);
          router.push('/orders');
        }}
      />
    </StorefrontLayout>
  );
}
