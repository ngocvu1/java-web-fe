'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CartIcon, CloseIcon, TrashIcon } from '@/components/Icons';
import { ProductImage } from '@/components/ProductImage';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage } from '@/lib/api';
import { formatVND } from '@/lib/format';

export function CartDrawer() {
  const router = useRouter();
  const { user, openLogin } = useAuth();
  const { cart, drawerOpen, setDrawerOpen, updateItem, removeItem } = useCart();
  const { toast } = useToast();
  const [busyItemId, setBusyItemId] = useState<number | null>(null);

  if (!drawerOpen) return null;

  const handleQtyChange = async (itemId: number, nextQty: number, stock: number) => {
    if (nextQty < 1) return;
    if (nextQty > stock) {
      toast('Số lượng vượt quá tồn kho hiện tại.', 'error');
      return;
    }
    setBusyItemId(itemId);
    try {
      await updateItem(itemId, nextQty);
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể cập nhật số lượng.'), 'error');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemove = async (itemId: number) => {
    setBusyItemId(itemId);
    try {
      await removeItem(itemId);
      toast('Đã xóa sản phẩm khỏi giỏ hàng.', 'info');
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể xóa sản phẩm.'), 'error');
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setDrawerOpen(false);
      }}
    >
      <div className="drawer-panel">
        <div className="modal-header">
          <h3 className="modal-title">Giỏ hàng ({cart.totalQuantity})</h3>
          <button
            type="button"
            className="modal-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Đóng giỏ hàng"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="drawer-body">
          {!user ? (
            <div className="empty-state">
              <p>Vui lòng đăng nhập để xem giỏ hàng của bạn.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setDrawerOpen(false);
                  openLogin();
                }}
              >
                Đăng nhập ngay
              </button>
            </div>
          ) : cart.items.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <CartIcon />
              </div>
              <p>Giỏ hàng của bạn đang trống.</p>
            </div>
          ) : (
            cart.items.map((it) => (
              <div key={it.id} className="cart-item-row">
                <ProductImage
                  src={it.hinhAnh}
                  alt={it.tenSanPham}
                  productName={it.tenSanPham}
                  productCode={it.maSanPham}
                  colorHex={it.maMau}
                  className="cart-item-img"
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="fw-600" style={{ fontSize: 13.5 }}>
                    {it.tenSanPham}
                  </div>
                  <div className="text-muted" style={{ fontSize: 12 }}>
                    {it.tenMau} / {it.tenKichThuoc} • Tồn: {it.soLuongTon}
                  </div>
                  <div className="text-accent fw-700 mt-2">{formatVND(it.donGia)}</div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="qty-stepper">
                      <button
                        type="button"
                        disabled={busyItemId === it.id || it.soLuong <= 1}
                        onClick={() => handleQtyChange(it.id, it.soLuong - 1, it.soLuongTon)}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={it.soLuongTon}
                        value={it.soLuong}
                        disabled={busyItemId === it.id}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (val >= 1) handleQtyChange(it.id, val, it.soLuongTon);
                        }}
                      />
                      <button
                        type="button"
                        disabled={busyItemId === it.id || it.soLuong >= it.soLuongTon}
                        onClick={() => handleQtyChange(it.id, it.soLuong + 1, it.soLuongTon)}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm text-danger"
                      disabled={busyItemId === it.id}
                      onClick={() => handleRemove(it.id)}
                      title="Xóa"
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {user && cart.items.length > 0 ? (
          <div className="drawer-footer">
            <div className="flex justify-between items-center mb-3">
              <span className="text-secondary fw-600">Tạm tính:</span>
              <span className="sf-price-current" style={{ fontSize: 19 }}>
                {formatVND(cart.subtotal)}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={() => {
                setDrawerOpen(false);
                router.push('/checkout');
              }}
            >
              Tiến hành Đặt hàng
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
