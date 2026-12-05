'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CartIcon } from '@/components/Icons';
import { Modal } from '@/components/Modal';
import { ProductImage } from '@/components/ProductImage';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, productsApi } from '@/lib/api';
import { formatVND } from '@/lib/format';
import type { ProductDetailDto } from '@/types/api';

interface ProductDetailModalProps {
  productId: number | null;
  onClose: () => void;
}

export function ProductDetailModal({ productId, onClose }: ProductDetailModalProps) {
  const router = useRouter();
  const { user, openLogin } = useAuth();
  const { addItem, setDrawerOpen } = useCart();
  const { toast } = useToast();

  const [detail, setDetail] = useState<ProductDetailDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedColorId, setSelectedColorId] = useState<number>(0);
  const [selectedSizeId, setSelectedSizeId] = useState<number>(0);
  const [selectedImgIdx, setSelectedImgIdx] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!productId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setSelectedImgIdx(0);
    setQty(1);
    productsApi
      .getById(productId, true)
      .then((res) => {
        if (cancelled) return;
        const p = res.data;
        setDetail(p);
        const active = (p.variants || []).filter((v) => v.trangThai === 'hoat_dong');
        const first = active[0] || p.variants?.[0];
        setSelectedColorId(first ? first.mauSacId : 0);
        setSelectedSizeId(first ? first.kichThuocId : 0);
      })
      .catch((err) => {
        if (!cancelled) {
          toast(getErrorMessage(err, 'Không tải được chi tiết sản phẩm.'), 'error');
          onClose();
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productId, onClose, toast]);

  const activeVariants = useMemo(
    () => (detail?.variants || []).filter((v) => v.trangThai === 'hoat_dong'),
    [detail]
  );

  const colors = useMemo(() => {
    const map = new Map<number, { id: number; tenMau: string; maMau: string }>();
    activeVariants.forEach((v) => {
      if (!map.has(v.mauSacId)) {
        map.set(v.mauSacId, { id: v.mauSacId, tenMau: v.tenMau, maMau: v.maMau });
      }
    });
    return Array.from(map.values());
  }, [activeVariants]);

  const sizes = useMemo(() => {
    const map = new Map<number, { id: number; tenKichThuoc: string; thuTuHienThi: number }>();
    activeVariants.forEach((v) => {
      if (!map.has(v.kichThuocId)) {
        map.set(v.kichThuocId, {
          id: v.kichThuocId,
          tenKichThuoc: v.tenKichThuoc,
          thuTuHienThi: v.thuTuHienThi,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.thuTuHienThi - b.thuTuHienThi);
  }, [activeVariants]);

  const currentVariant = useMemo(
    () =>
      activeVariants.find(
        (v) => v.mauSacId === selectedColorId && v.kichThuocId === selectedSizeId
      ) || null,
    [activeVariants, selectedColorId, selectedSizeId]
  );

  const selectedColor = colors.find((c) => c.id === selectedColorId);
  const selectedSize = sizes.find((s) => s.id === selectedSizeId);

  const galleryImages = useMemo(() => {
    if (!detail) return [];
    if (detail.images && detail.images.length > 0) {
      return detail.images.map((i) => i.duongDanHinhAnh);
    }
    return detail.mainImage ? [detail.mainImage] : [];
  }, [detail]);

  const handleSelectColor = (colorId: number) => {
    setSelectedColorId(colorId);
    const hasCombo = activeVariants.some(
      (v) => v.mauSacId === colorId && v.kichThuocId === selectedSizeId
    );
    if (!hasCombo) {
      const firstMatch = activeVariants.find((v) => v.mauSacId === colorId);
      if (firstMatch) setSelectedSizeId(firstMatch.kichThuocId);
    }
  };

  const handleAdd = async (goToCheckout: boolean) => {
    if (!user) {
      toast('Vui lòng đăng nhập để mua hàng.', 'warning');
      onClose();
      openLogin();
      return;
    }
    if (!currentVariant) return;
    if (qty > currentVariant.soLuongTon) {
      toast('Số lượng vượt quá tồn kho hiện tại.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await addItem(currentVariant.id, qty);
      toast('Đã thêm sản phẩm vào giỏ hàng!', 'success');
      onClose();
      if (goToCheckout) {
        setDrawerOpen(false);
        router.push('/checkout');
      } else {
        setDrawerOpen(true);
      }
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể thêm vào giỏ hàng.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const curPrice = currentVariant?.giaHienTai ?? 0;
  const basePrice = currentVariant?.giaBan ?? 0;
  const hasSale =
    Boolean(currentVariant?.giaKhuyenMai) &&
    Number(currentVariant?.giaKhuyenMai) > 0 &&
    curPrice < basePrice;

  return (
    <Modal open={Boolean(productId)} title="Chi tiết sản phẩm" onClose={onClose} size="lg">
      {loading || !detail ? (
        <div className="empty-state">
          <div className="spinner" />
          <p>Đang tải thông tin sản phẩm...</p>
        </div>
      ) : (
        <div className="pd-grid">
          <div>
            <div className="pd-main-img">
              <ProductImage
                src={galleryImages[selectedImgIdx] || detail.mainImage}
                alt={detail.tenSanPham}
                productName={detail.tenSanPham}
                categoryName={detail.tenDanhMuc}
                productCode={
                  selectedColor
                    ? `${detail.maSanPham} • ${selectedColor.tenMau}`
                    : detail.maSanPham
                }
                colorHex={selectedColor?.maMau}
                viewMode={selectedImgIdx === 1 ? 'detail' : selectedImgIdx >= 2 ? 'tag' : 'front'}
              />
            </div>
            {galleryImages.length > 0 ? (
              <div className="pd-thumbs">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    className={`pd-thumb-btn${idx === selectedImgIdx ? ' active' : ''}`}
                    onClick={() => setSelectedImgIdx(idx)}
                  >
                    <ProductImage
                      src={imgUrl}
                      alt={`${detail.tenSanPham} ${idx + 1}`}
                      productName={detail.tenSanPham}
                      categoryName={detail.tenDanhMuc}
                      productCode={detail.maSanPham}
                      colorHex={selectedColor?.maMau}
                      viewMode={idx === 1 ? 'detail' : idx >= 2 ? 'tag' : 'front'}
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div>
            <div className="text-muted mb-2" style={{ fontSize: 12.5, fontWeight: 600 }}>
              {detail.tenDanhMuc || 'Thời trang'} • Mã SP: {detail.maSanPham} • {detail.luotXem} lượt
              xem
            </div>
            <h2 style={{ margin: '0 0 10px', fontSize: 21 }}>{detail.tenSanPham}</h2>

            <div className="flex items-center gap-3 mb-3">
              {!currentVariant ? (
                <span className="badge badge-muted">Phiên bản này hiện chưa có</span>
              ) : (
                <>
                  <span className="sf-price-current" style={{ fontSize: 22 }}>
                    {formatVND(curPrice)}
                  </span>
                  {hasSale ? (
                    <>
                      <span className="sf-price-old" style={{ fontSize: 15 }}>
                        {formatVND(basePrice)}
                      </span>
                      <span className="badge badge-danger">
                        -{Math.round((1 - curPrice / basePrice) * 100)}%
                      </span>
                    </>
                  ) : null}
                </>
              )}
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, margin: '0 0 16px' }}>
              {detail.moTa || 'Chất liệu cao cấp, chuẩn form N11 Studio.'}
            </p>

            <div className="pd-option-group">
              <span className="pd-option-label">
                Màu sắc: <span className="text-accent">{selectedColor?.tenMau || ''}</span>
              </span>
              <div className="pd-option-list">
                {colors.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`pd-chip${c.id === selectedColorId ? ' active' : ''}`}
                    onClick={() => handleSelectColor(c.id)}
                  >
                    <span className="color-dot" style={{ background: c.maMau }} />
                    {c.tenMau}
                  </button>
                ))}
              </div>
            </div>

            <div className="pd-option-group">
              <span className="pd-option-label">
                Kích thước: <span className="text-accent">{selectedSize?.tenKichThuoc || ''}</span>
              </span>
              <div className="pd-option-list">
                {sizes.map((s) => {
                  const exists = activeVariants.some(
                    (v) => v.mauSacId === selectedColorId && v.kichThuocId === s.id
                  );
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`pd-chip${s.id === selectedSizeId ? ' active' : ''}`}
                      disabled={!exists}
                      onClick={() => setSelectedSizeId(s.id)}
                    >
                      {s.tenKichThuoc}
                    </button>
                  );
                })}
              </div>
            </div>

            {currentVariant ? (
              <div className="mb-3" style={{ fontSize: 13 }}>
                <span>
                  SKU: <strong className="font-mono">{currentVariant.maSku}</strong>
                </span>{' '}
                •{' '}
                {currentVariant.soLuongTon > 0 ? (
                  <span className="text-success fw-600">
                    Còn {currentVariant.soLuongTon} sản phẩm trong kho
                  </span>
                ) : (
                  <span className="text-danger fw-600">Hết hàng</span>
                )}
              </div>
            ) : null}

            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <div className="qty-stepper">
                <button
                  type="button"
                  onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                >
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  max={currentVariant?.soLuongTon || 1}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                />
                <button
                  type="button"
                  onClick={() =>
                    setQty((prev) =>
                      currentVariant ? Math.min(currentVariant.soLuongTon, prev + 1) : prev + 1
                    )
                  }
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={!currentVariant || currentVariant.soLuongTon <= 0 || submitting}
                onClick={() => handleAdd(false)}
              >
                <CartIcon /> {submitting ? 'Đang thêm...' : 'Thêm vào giỏ hàng'}
              </button>

              <button
                type="button"
                className="btn btn-dark"
                disabled={!currentVariant || currentVariant.soLuongTon <= 0 || submitting}
                onClick={() => handleAdd(true)}
              >
                Mua ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
