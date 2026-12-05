'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/Badges';
import { BoxIcon, ChartIcon, RefreshIcon, TagIcon, TruckIcon } from '@/components/Icons';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, ordersApi, productsApi } from '@/lib/api';
import { formatVND } from '@/lib/format';
import type { OrderDetailDto, ProductDetailDto } from '@/types/api';

interface LowStockRow {
  variantId: number;
  tenSanPham: string;
  maSku: string;
  tenMau: string;
  tenKichThuoc: string;
  soLuongTon: number;
}

export default function AdminOverviewPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<OrderDetailDto[]>([]);
  const [products, setProducts] = useState<ProductDetailDto[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, prodRes] = await Promise.all([
        ordersApi.list({}),
        productsApi.list({ includeInactive: true }),
      ]);
      setOrders(ordRes.data || []);
      setProducts(prodRes.data || []);
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể tải dữ liệu tổng quan.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    let totalRev = 0;
    let pendingCount = 0;
    orders.forEach((o) => {
      if (o.trangThaiMua !== 'giao_hang_that_bai') totalRev += Number(o.tongTien || 0);
      if (
        o.trangThaiMua === 'da_dat' ||
        o.trangThaiMua === 'dang_chuan_bi' ||
        o.trangThaiMua === 'dang_giao_hang'
      ) {
        pendingCount += 1;
      }
    });

    let activeProducts = 0;
    let totalStock = 0;
    const lowStock: LowStockRow[] = [];

    products.forEach((p) => {
      if (p.trangThai === 'hoat_dong') activeProducts += 1;
      (p.variants || []).forEach((v) => {
        if (v.trangThai === 'hoat_dong') {
          totalStock += Number(v.soLuongTon || 0);
          if (Number(v.soLuongTon || 0) <= 5) {
            lowStock.push({
              variantId: v.id,
              tenSanPham: p.tenSanPham,
              maSku: v.maSku,
              tenMau: v.tenMau,
              tenKichThuoc: v.tenKichThuoc,
              soLuongTon: v.soLuongTon,
            });
          }
        }
      });
    });

    return { totalRev, pendingCount, activeProducts, totalStock, lowStock };
  }, [orders, products]);

  if (loading) {
    return (
      <div className="card empty-state">
        <div className="spinner" />
        <p>Đang tải tổng quan hoạt động...</p>
      </div>
    );
  }

  return (
    <>
      <div className="dash-toolbar" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadData}>
          <RefreshIcon /> Làm mới dữ liệu
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Tổng doanh thu (hợp lệ)</div>
            <div className="kpi-value text-accent">{formatVND(stats.totalRev)}</div>
            <div className="kpi-sub">{orders.length} đơn hàng trong hệ thống</div>
          </div>
          <div
            className="kpi-icon"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <ChartIcon />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Đơn hàng cần xử lý</div>
            <div className="kpi-value">{stats.pendingCount}</div>
            <div className="kpi-sub">Đã đặt / Chuẩn bị / Đang giao</div>
          </div>
          <div
            className="kpi-icon"
            style={{ background: 'var(--info-bg)', color: 'var(--info)' }}
          >
            <TruckIcon />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Sản phẩm đang bán</div>
            <div className="kpi-value">{stats.activeProducts}</div>
            <div className="kpi-sub">Tổng tồn kho: {stats.totalStock} SP</div>
          </div>
          <div
            className="kpi-icon"
            style={{ background: 'var(--success-bg)', color: 'var(--success)' }}
          >
            <BoxIcon />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Cảnh báo sắp hết hàng</div>
            <div className="kpi-value text-danger">{stats.lowStock.length}</div>
            <div className="kpi-sub">Biến thể có tồn kho ≤ 5</div>
          </div>
          <div
            className="kpi-icon"
            style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}
          >
            <TagIcon />
          </div>
        </div>
      </div>

      <div className="chart-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Đơn hàng gần đây</h3>
            <Link href="/admin/orders" className="btn btn-ghost btn-sm">
              Xem tất cả →
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã ĐH</th>
                  <th>Khách hàng</th>
                  <th>Tổng tiền</th>
                  <th>Thanh toán</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty-state">
                      Chưa có đơn hàng nào.
                    </td>
                  </tr>
                ) : (
                  orders.slice(0, 6).map((o) => (
                    <tr key={o.id}>
                      <td>
                        <strong className="font-mono">{o.maDonHang}</strong>
                      </td>
                      <td>{o.tenNguoiNhan}</td>
                      <td className="fw-600">{formatVND(o.tongTien)}</td>
                      <td>
                        <PaymentStatusBadge status={o.trangThaiThanhToan} />
                      </td>
                      <td>
                        <OrderStatusBadge status={o.trangThaiMua} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Cảnh báo tồn kho thấp (≤ 5)</h3>
            <Link href="/admin/products" className="btn btn-ghost btn-sm">
              Nhập kho →
            </Link>
          </div>
          <div className="card-body">
            {stats.lowStock.length === 0 ? (
              <div className="text-muted">Tất cả biến thể đều đủ tồn kho.</div>
            ) : (
              stats.lowStock.map((v) => (
                <div
                  key={v.variantId}
                  className="flex justify-between items-center mb-3"
                  style={{ paddingBottom: 10, borderBottom: '1px solid var(--border)' }}
                >
                  <div>
                    <div className="fw-600" style={{ fontSize: 13 }}>
                      {v.tenSanPham}
                    </div>
                    <div className="text-muted" style={{ fontSize: 12 }}>
                      {v.maSku} • {v.tenMau} / {v.tenKichThuoc}
                    </div>
                  </div>
                  <span className="badge badge-danger">Còn {v.soLuongTon}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
