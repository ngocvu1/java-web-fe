'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckIcon, CloseIcon } from '@/components/Icons';
import { ProductImage } from '@/components/ProductImage';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, ordersApi, productsApi, promotionsApi, usersApi } from '@/lib/api';
import { printInvoice } from '@/lib/exporter';
import { formatVND } from '@/lib/format';
import type {
  ApplyPromotionResponse,
  PaymentMethod,
  ProductDetailDto,
  ProductVariantDto,
  UserDto,
} from '@/types/api';

interface FlatVariant {
  product: ProductDetailDto;
  variant: ProductVariantDto;
}

interface PosCartItem {
  variantId: number;
  soLuong: number;
}

export default function AdminPosPage() {
  const { toast } = useToast();
  const [products, setProducts] = useState<ProductDetailDto[]>([]);
  const [customers, setCustomers] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('Khách mua tại quầy');
  const [customerPhone, setCustomerPhone] = useState('0900000000');
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<ApplyPromotionResponse | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('tien_mat');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, custRes] = await Promise.all([
        productsApi.list({ includeInactive: false }),
        usersApi.listCustomers({}),
      ]);
      setProducts(prodRes.data || []);
      setCustomers(custRes.data || []);
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể tải dữ liệu POS.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const allVariants = useMemo<FlatVariant[]>(() => {
    const list: FlatVariant[] = [];
    products.forEach((p) => {
      if (p.trangThai !== 'hoat_dong') return;
      (p.variants || []).forEach((v) => {
        if (v.trangThai === 'hoat_dong') {
          list.push({ product: p, variant: v });
        }
      });
    });
    return list;
  }, [products]);

  const variantMap = useMemo(() => {
    const map = new Map<number, FlatVariant>();
    allVariants.forEach((fv) => map.set(fv.variant.id, fv));
    return map;
  }, [allVariants]);

  const filteredVariants = useMemo(() => {
    const kw = search.trim().toLowerCase();
    if (!kw) return allVariants;
    return allVariants.filter(
      ({ product, variant }) =>
        product.tenSanPham.toLowerCase().includes(kw) ||
        product.maSanPham.toLowerCase().includes(kw) ||
        variant.maSku.toLowerCase().includes(kw)
    );
  }, [allVariants, search]);

  const tamTinh = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const info = variantMap.get(item.variantId);
        return sum + (info ? info.variant.giaHienTai * item.soLuong : 0);
      }, 0),
    [cart, variantMap]
  );

  const discount = appliedPromo?.giamGia || 0;
  const tongThu = Math.max(0, tamTinh - discount);

  const addToPosCart = (variantId: number) => {
    const info = variantMap.get(variantId);
    if (!info) return;
    setCart((prev) => {
      const ex = prev.find((x) => x.variantId === variantId);
      const nextQty = (ex ? ex.soLuong : 0) + 1;
      if (nextQty > info.variant.soLuongTon) {
        toast('Số lượng sản phẩm trong kho không đủ.', 'error');
        return prev;
      }
      if (ex) {
        return prev.map((x) => (x.variantId === variantId ? { ...x, soLuong: nextQty } : x));
      }
      return [...prev, { variantId, soLuong: 1 }];
    });
  };

  const updatePosQty = (variantId: number, delta: number) => {
    const info = variantMap.get(variantId);
    if (!info) return;
    setCart((prev) =>
      prev.map((x) => {
        if (x.variantId !== variantId) return x;
        const next = x.soLuong + delta;
        if (next < 1) return x;
        if (next > info.variant.soLuongTon) {
          toast('Vượt quá tồn kho.', 'error');
          return x;
        }
        return { ...x, soLuong: next };
      })
    );
  };

  const removePosItem = (variantId: number) => {
    setCart((prev) => prev.filter((x) => x.variantId !== variantId));
  };

  const handleCustomerSelect = (val: string) => {
    setCustomerId(val);
    if (!val) {
      setCustomerName('Khách mua tại quầy');
      setCustomerPhone('0900000000');
      return;
    }
    const found = customers.find((c) => String(c.id) === val);
    if (found) {
      setCustomerName(found.hoTen);
      setCustomerPhone(found.soDienThoai);
    }
  };

  const handleApplyPromo = async () => {
    const code = promoCode.trim();
    if (!code) {
      setAppliedPromo(null);
      return;
    }
    if (tamTinh <= 0) {
      toast('Vui lòng chọn sản phẩm trước khi áp mã khuyến mãi.', 'warning');
      return;
    }
    try {
      const res = await promotionsApi.apply(code, tamTinh);
      setPromoCode(res.data.maKhuyenMai);
      setAppliedPromo(res.data);
      toast(res.message || 'Áp dụng khuyến mãi thành công!', 'success');
    } catch (err) {
      setAppliedPromo(null);
      toast(getErrorMessage(err, 'Mã khuyến mãi không hợp lệ.'), 'error');
    }
  };

  const handleSubmitPos = async () => {
    if (cart.length === 0) {
      toast('Vui lòng chọn ít nhất 1 sản phẩm.', 'error');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      toast('Vui lòng nhập tên và số điện thoại khách hàng.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await ordersApi.create({
        tenNguoiNhan: customerName.trim(),
        soDienThoaiNguoiNhan: customerPhone.trim(),
        diaChiGiaoHang: 'Mua trực tiếp tại quầy N11 Studio',
        ghiChu: 'Đơn hàng POS tại quầy',
        phuongThucThanhToan: paymentMethod,
        maKhuyenMai: appliedPromo?.maKhuyenMai || undefined,
        isPos: true,
        khachHangId: customerId ? Number(customerId) : undefined,
        items: cart.map((c) => ({
          bienTheSanPhamId: c.variantId,
          soLuong: c.soLuong,
        })),
      });
      toast(res.message || 'Lập đơn hàng tại quầy thành công!', 'success');
      setCart([]);
      setPromoCode('');
      setAppliedPromo(null);
      setCustomerId('');
      setCustomerName('Khách mua tại quầy');
      setCustomerPhone('0900000000');
      await loadData();
      if (res.data) {
        printInvoice(res.data);
      }
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể lập đơn POS.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="card empty-state">
        <div className="spinner" />
        <p>Đang tải danh sách sản phẩm bán tại quầy...</p>
      </div>
    );
  }

  return (
    <div className="pos-layout">
      <div className="card">
        <div className="card-header flex-wrap">
          <h3 className="card-title">Tra cứu sản phẩm / Biến thể</h3>
          <input
            type="search"
            className="form-control"
            style={{ maxWidth: 280 }}
            placeholder="Tìm tên SP, mã SP, SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="card-body">
          <div className="pos-product-grid">
            {filteredVariants.slice(0, 40).map(({ product, variant }) => (
              <div key={variant.id} className="pos-variant-card">
                <div className="flex gap-2 items-center">
                  <ProductImage
                    src={product.mainImage}
                    alt={product.tenSanPham}
                    productName={product.tenSanPham}
                    categoryName={product.tenDanhMuc}
                    productCode={product.maSanPham}
                    colorHex={variant.maMau}
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 6,
                      objectFit: 'cover',
                      border: '1px solid var(--border)',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      className="fw-600"
                      style={{
                        fontSize: 13,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {product.tenSanPham}
                    </div>
                    <div className="text-muted" style={{ fontSize: 11.5 }}>
                      {variant.maSku} • {variant.tenMau} / {variant.tenKichThuoc}
                    </div>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <strong className="text-accent">{formatVND(variant.giaHienTai)}</strong>{' '}
                    <span className="text-muted" style={{ fontSize: 11.5 }}>
                      (Tồn: {variant.soLuongTon})
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={variant.soLuongTon <= 0}
                    onClick={() => addToPosCart(variant.id)}
                  >
                    + Thêm
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Hóa đơn bán hàng tại quầy</h3>
          {cart.length > 0 ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm text-danger"
              onClick={() => {
                setCart([]);
                setPromoCode('');
                setAppliedPromo(null);
              }}
            >
              Làm mới
            </button>
          ) : null}
        </div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">Chọn khách hàng</label>
            <select
              className="form-control"
              value={customerId}
              onChange={(e) => handleCustomerSelect(e.target.value)}
            >
              <option value="">-- Khách lẻ mua tại quầy --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.hoTen} ({c.soDienThoai})
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tên khách hàng *</label>
              <input
                className="form-control"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Số điện thoại *</label>
              <input
                className="form-control"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </div>

          <div style={{ maxHeight: 230, overflowY: 'auto', marginBottom: 12 }}>
            {cart.length === 0 ? (
              <div className="empty-state" style={{ padding: 24 }}>
                Chưa có sản phẩm nào trong phiếu bán hàng.
              </div>
            ) : (
              cart.map((item) => {
                const info = variantMap.get(item.variantId);
                if (!info) return null;
                const lineTotal = info.variant.giaHienTai * item.soLuong;
                return (
                  <div
                    key={item.variantId}
                    className="flex justify-between items-center mb-2"
                    style={{
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--border)',
                      gap: 8,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="fw-600" style={{ fontSize: 13 }}>
                        {info.product.tenSanPham}
                      </div>
                      <div className="text-muted" style={{ fontSize: 11.5 }}>
                        {info.variant.maSku} • {info.variant.tenMau}/{info.variant.tenKichThuoc} •{' '}
                        {formatVND(info.variant.giaHienTai)}
                      </div>
                    </div>
                    <div className="qty-stepper">
                      <button
                        type="button"
                        onClick={() => updatePosQty(item.variantId, -1)}
                      >
                        −
                      </button>
                      <input type="number" readOnly value={item.soLuong} style={{ width: 38 }} />
                      <button
                        type="button"
                        onClick={() => updatePosQty(item.variantId, 1)}
                      >
                        +
                      </button>
                    </div>
                    <div className="fw-600" style={{ minWidth: 85, textAlign: 'right' }}>
                      {formatVND(lineTotal)}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm text-danger"
                      onClick={() => removePosItem(item.variantId)}
                    >
                      <CloseIcon />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex gap-2 mb-3">
            <input
              className="form-control"
              placeholder="Mã khuyến mãi (VD: NEWUSER15)"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
            />
            <button type="button" className="btn btn-secondary" onClick={handleApplyPromo}>
              Áp dụng
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">Phương thức thanh toán</label>
            <select
              className="form-control"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            >
              <option value="tien_mat">Tiền mặt tại quầy</option>
              <option value="qr_chuyen_khoan">QR chuyển khoản</option>
            </select>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
            <div className="flex justify-between mb-2">
              <span>Tạm tính:</span>
              <span>{formatVND(tamTinh)}</span>
            </div>
            <div className="flex justify-between mb-2">
              <span>Giảm giá:</span>
              <span className="text-success">-{formatVND(discount)}</span>
            </div>
            <div
              className="flex justify-between mb-3"
              style={{ fontSize: 18, fontWeight: 800 }}
            >
              <span>Tổng thu:</span>
              <span className="text-accent">{formatVND(tongThu)}</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              disabled={submitting}
              onClick={handleSubmitPos}
            >
              <CheckIcon /> {submitting ? 'Đang lập đơn...' : 'Hoàn tất lập đơn & In hóa đơn'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
