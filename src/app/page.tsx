'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { EyeIcon, RefreshIcon, SearchIcon } from '@/components/Icons';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { ProductImage } from '@/components/ProductImage';
import { StorefrontLayout } from '@/components/StorefrontLayout';
import { useToast } from '@/contexts/ToastContext';
import { catalogApi, getErrorMessage, productsApi, promotionsApi } from '@/lib/api';
import { formatVND } from '@/lib/format';
import type { ColorDto, ProductDetailDto, PromotionDto, SizeDto } from '@/types/api';

type PriceRange = '' | 'under_400' | '400_700' | 'over_700';
type SortOption = 'newest' | 'popular' | 'price_asc' | 'price_desc';

function getPriceBounds(range: PriceRange): { minPrice?: number; maxPrice?: number } {
  if (range === 'under_400') return { maxPrice: 400000 };
  if (range === '400_700') return { minPrice: 400000, maxPrice: 700000 };
  if (range === 'over_700') return { minPrice: 700000 };
  return {};
}

function CatalogContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [keyword, setKeyword] = useState(() => searchParams.get('keyword') || '');
  const [debouncedKeyword, setDebouncedKeyword] = useState(() => searchParams.get('keyword') || '');
  const [danhMucId, setDanhMucId] = useState<number>(() => Number(searchParams.get('danhMucId') || 0));
  const [mauSacId, setMauSacId] = useState<number>(0);
  const [kichThuocId, setKichThuocId] = useState<number>(0);
  const [priceRange, setPriceRange] = useState<PriceRange>('');
  const [sort, setSort] = useState<SortOption>('newest');

  const [colors, setColors] = useState<ColorDto[]>([]);
  const [sizes, setSizes] = useState<SizeDto[]>([]);
  const [promos, setPromos] = useState<PromotionDto[]>([]);
  const [products, setProducts] = useState<ProductDetailDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [openProductId, setOpenProductId] = useState<number | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedKeyword(keyword), 250);
    return () => clearTimeout(t);
  }, [keyword]);

  useEffect(() => {
    Promise.allSettled([
      catalogApi.listColors(),
      catalogApi.listSizes(),
      promotionsApi.listActive(),
    ]).then(([colRes, sizeRes, promoRes]) => {
      if (colRes.status === 'fulfilled') {
        setColors((colRes.value.data || []).filter((c) => c.trangThai === 'hoat_dong'));
      }
      if (sizeRes.status === 'fulfilled') {
        setSizes((sizeRes.value.data || []).filter((s) => s.trangThai === 'hoat_dong'));
      }
      if (promoRes.status === 'fulfilled') {
        setPromos(promoRes.value.data || []);
      }
    });
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const bounds = getPriceBounds(priceRange);
      const res = await productsApi.list({
        keyword: debouncedKeyword || undefined,
        danhMucId: danhMucId || undefined,
        mauSacId: mauSacId || undefined,
        kichThuocId: kichThuocId || undefined,
        minPrice: bounds.minPrice,
        maxPrice: bounds.maxPrice,
        sort,
      });
      setProducts(res.data || []);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Không thể tải danh sách sản phẩm từ máy chủ.'));
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedKeyword, danhMucId, mauSacId, kichThuocId, priceRange, sort]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const resetFilters = () => {
    setKeyword('');
    setDebouncedKeyword('');
    setDanhMucId(0);
    setMauSacId(0);
    setKichThuocId(0);
    setPriceRange('');
    setSort('newest');
  };

  const handleCopyPromo = async (code: string) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(code);
      }
      toast(`Đã sao chép mã khuyến mãi: ${code}`, 'success');
    } catch {
      toast(`Mã khuyến mãi: ${code}`, 'info');
    }
  };

  return (
    <StorefrontLayout
      keyword={keyword}
      onKeywordChange={setKeyword}
      selectedCategoryId={danhMucId}
      onSelectCategory={setDanhMucId}
    >
      {/* Hero Banner */}
      <section className="sf-hero">
        <div>
          <span className="sf-hero-tag">Bộ sưu tập Thu Đông 2026</span>
          <h1>Thời trang tối giản, chuẩn form từng đường nét</h1>
          <p>
            Đặt hàng nhanh chóng, chọn đúng màu sắc &amp; kích thước, thanh toán linh hoạt COD hoặc
            QR VNPay, theo dõi đơn hàng theo thời gian thực.
          </p>
          <div className="flex gap-2">
            <a href="#catalog-grid" className="btn btn-primary">
              Khám phá ngay ({products.length} sản phẩm)
            </a>
          </div>
        </div>

        <div className="sf-hero-vouchers">
          <div className="sf-hero-vouchers-title">
            Mã khuyến mãi đang áp dụng (Nhấn để sao chép)
          </div>
          <div className="sf-voucher-list">
            {promos.length > 0 ? (
              promos.slice(0, 3).map((km) => (
                <div
                  key={km.id}
                  className="sf-voucher-item"
                  onClick={() => handleCopyPromo(km.maKhuyenMai)}
                >
                  <div>
                    <strong style={{ color: '#FDBA74' }}>{km.maKhuyenMai}</strong> • Giảm{' '}
                    {km.phanTramKhuyenMai}%
                    <div style={{ fontSize: 11.5, color: '#E4E4E7' }}>{km.tenKhuyenMai}</div>
                  </div>
                  <span className="badge badge-accent">Sao chép</span>
                </div>
              ))
            ) : (
              <div style={{ fontSize: 13, color: '#E4E4E7' }}>
                Hiện chưa có mã khuyến mãi nào.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="sf-filter-bar">
        <div className="sf-filter-group">
          <label htmlFor="sf-filter-price">Khoảng giá</label>
          <select
            id="sf-filter-price"
            className="form-control"
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value as PriceRange)}
          >
            <option value="">Tất cả mức giá</option>
            <option value="under_400">Dưới 400.000 ₫</option>
            <option value="400_700">400.000 ₫ – 700.000 ₫</option>
            <option value="over_700">Trên 700.000 ₫</option>
          </select>
        </div>

        <div className="sf-filter-group">
          <label htmlFor="sf-filter-sort">Sắp xếp</label>
          <select
            id="sf-filter-sort"
            className="form-control"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
          >
            <option value="newest">Mới nhất</option>
            <option value="popular">Xem nhiều nhất</option>
            <option value="price_asc">Giá thấp đến cao</option>
            <option value="price_desc">Giá cao đến thấp</option>
          </select>
        </div>

        <div className="sf-filter-group" style={{ flex: 1, minWidth: 210 }}>
          <label>Màu sắc</label>
          <div className="sf-swatch-row">
            <button
              type="button"
              className={`sf-size-btn${mauSacId === 0 ? ' active' : ''}`}
              onClick={() => setMauSacId(0)}
            >
              Tất cả
            </button>
            {colors.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`sf-swatch-btn${mauSacId === m.id ? ' active' : ''}`}
                style={{ background: m.maMau }}
                title={m.tenMau}
                onClick={() => setMauSacId(m.id)}
              />
            ))}
          </div>
        </div>

        <div className="sf-filter-group" style={{ flex: 1, minWidth: 210 }}>
          <label>Kích thước</label>
          <div className="sf-size-row">
            <button
              type="button"
              className={`sf-size-btn${kichThuocId === 0 ? ' active' : ''}`}
              onClick={() => setKichThuocId(0)}
            >
              Tất cả
            </button>
            {sizes.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`sf-size-btn${kichThuocId === s.id ? ' active' : ''}`}
                onClick={() => setKichThuocId(s.id)}
              >
                {s.tenKichThuoc}
              </button>
            ))}
          </div>
        </div>

        <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
          <RefreshIcon /> Đặt lại
        </button>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="card empty-state">
          <div className="spinner" />
          <p>Đang tải danh sách sản phẩm...</p>
        </div>
      ) : loadError ? (
        <div className="card empty-state">
          <h3 style={{ margin: '0 0 6px' }} className="text-danger">
            Không thể kết nối Back-end
          </h3>
          <p style={{ margin: '0 0 14px' }}>{loadError}</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={fetchProducts}>
            <RefreshIcon /> Thử lại
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">
            <SearchIcon />
          </div>
          <h3 style={{ margin: '0 0 6px' }}>Không tìm thấy sản phẩm phù hợp.</h3>
          <p style={{ margin: '0 0 14px' }}>
            Vui lòng thử từ khóa hoặc điều chỉnh lại bộ lọc danh mục, màu sắc, kích thước.
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={resetFilters}>
            Xem tất cả sản phẩm
          </button>
        </div>
      ) : (
        <div id="catalog-grid" className="sf-product-grid">
          {products.map((p) => {
            const hasSale = p.minPrice > 0 && p.minPrice < p.minBasePrice;
            const seen = new Set<number>();
            const uniqueColors: Array<{ id: number; tenMau: string; maMau: string }> = [];
            (p.variants || []).forEach((v) => {
              if (v.trangThai === 'hoat_dong' && !seen.has(v.mauSacId)) {
                seen.add(v.mauSacId);
                uniqueColors.push({ id: v.mauSacId, tenMau: v.tenMau, maMau: v.maMau });
              }
            });
            const primaryColor = uniqueColors[0]?.maMau;

            return (
              <article key={p.id} className="sf-product-card">
                <div
                  className="sf-product-thumb"
                  onClick={() => setOpenProductId(p.id)}
                >
                  <ProductImage
                    src={p.mainImage}
                    alt={p.tenSanPham}
                    productName={p.tenSanPham}
                    categoryName={p.tenDanhMuc}
                    productCode={p.maSanPham}
                    colorHex={primaryColor}
                  />
                  <div className="sf-product-badges">
                    {hasSale ? <span className="badge badge-danger">Giảm giá</span> : null}
                    {p.totalStock === 0 ? (
                      <span className="badge badge-muted">Hết hàng</span>
                    ) : p.totalStock <= 5 ? (
                      <span className="badge badge-warning">Sắp hết</span>
                    ) : null}
                  </div>
                </div>

                <div className="sf-product-body">
                  <div className="sf-product-cat">
                    {p.tenDanhMuc || 'Thời trang'} • {p.maSanPham}
                  </div>
                  <h3
                    className="sf-product-name"
                    onClick={() => setOpenProductId(p.id)}
                  >
                    {p.tenSanPham}
                  </h3>
                  <div className="sf-product-colors">
                    {uniqueColors.map((c) => (
                      <span
                        key={c.id}
                        className="color-dot"
                        style={{ background: c.maMau }}
                        title={c.tenMau}
                      />
                    ))}
                    <span className="text-muted" style={{ fontSize: 11.5, marginLeft: 4 }}>
                      {p.variants?.length || 0} phiên bản
                    </span>
                  </div>
                  <div className="sf-product-price-row">
                    <span className="sf-price-current">{formatVND(p.minPrice)}</span>
                    {hasSale ? (
                      <span className="sf-price-old">{formatVND(p.minBasePrice)}</span>
                    ) : null}
                  </div>
                  <div className="sf-product-meta">
                    <span className="flex items-center gap-2">
                      <EyeIcon size={14} /> {p.luotXem} lượt xem
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setOpenProductId(p.id)}
                    >
                      Chọn mua
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ProductDetailModal
        productId={openProductId}
        onClose={() => setOpenProductId(null)}
      />
    </StorefrontLayout>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="empty-state">
          <div className="spinner" />
          <p>Đang khởi tạo cửa hàng...</p>
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  );
}
