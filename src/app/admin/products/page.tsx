'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { EditIcon, PlusIcon, TrashIcon } from '@/components/Icons';
import { Modal } from '@/components/Modal';
import { ProductImage } from '@/components/ProductImage';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { catalogApi, getErrorMessage, productsApi } from '@/lib/api';
import { isAdminRole } from '@/lib/enums';
import { formatVND } from '@/lib/format';
import {
  GARMENT_TYPE_OPTIONS,
  GarmentType,
  inferGarmentType,
  renderGarmentDataUri,
} from '@/lib/productArt';
import type {
  CategoryDto,
  ColorDto,
  ProductDetailDto,
  ProductVariantInput,
  RecordStatus,
  SizeDto,
} from '@/types/api';

interface VariantDraft {
  id: number | null;
  mauSacId: number;
  kichThuocId: number;
  maSku: string;
  giaBan: string;
  giaKhuyenMai: string;
  soLuongTon: string;
  trangThai: RecordStatus;
}

export default function AdminProductsPage() {
  const { user } = useAuth();
  const { toast, confirm } = useToast();
  const isAdmin = isAdminRole(user?.vaiTro);

  const [products, setProducts] = useState<ProductDetailDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [colors, setColors] = useState<ColorDto[]>([]);
  const [sizes, setSizes] = useState<SizeDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');

  // Quick stock modal
  const [stockProduct, setStockProduct] = useState<ProductDetailDto | null>(null);
  const [stockDrafts, setStockDrafts] = useState<Record<number, string>>({});
  const [savingStockId, setSavingStockId] = useState<number | null>(null);

  // Add/Edit product modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [maSanPham, setMaSanPham] = useState('');
  const [tenSanPham, setTenSanPham] = useState('');
  const [danhMucId, setDanhMucId] = useState<number>(0);
  const [ngayNhap, setNgayNhap] = useState('');
  const [trangThai, setTrangThai] = useState<RecordStatus>('hoat_dong');
  const [moTa, setMoTa] = useState('');
  const [garmentType, setGarmentType] = useState<GarmentType>('tshirt');
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    Promise.allSettled([
      catalogApi.listCategories(),
      catalogApi.listColors(),
      catalogApi.listSizes(),
    ]).then(([catRes, colRes, szRes]) => {
      if (catRes.status === 'fulfilled') setCategories(catRes.value.data || []);
      if (colRes.status === 'fulfilled') setColors(colRes.value.data || []);
      if (szRes.status === 'fulfilled') setSizes(szRes.value.data || []);
    });
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await productsApi.list({
        keyword: debouncedSearch || undefined,
        danhMucId: catFilter ? Number(catFilter) : undefined,
        includeInactive: true,
      });
      setProducts(res.data || []);
    } catch (err) {
      toast(getErrorMessage(err, 'Không tải được danh sách sản phẩm.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, catFilter, toast]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const openStockModal = async (productId: number) => {
    try {
      const res = await productsApi.getById(productId, false);
      const p = res.data;
      setStockProduct(p);
      const drafts: Record<number, string> = {};
      (p.variants || []).forEach((v) => {
        drafts[v.id] = String(v.soLuongTon);
      });
      setStockDrafts(drafts);
    } catch (err) {
      toast(getErrorMessage(err, 'Không tải được chi tiết tồn kho.'), 'error');
    }
  };

  const handleSaveVariantStock = async (variantId: number) => {
    const val = Number(stockDrafts[variantId]);
    if (Number.isNaN(val) || val < 0) {
      toast('Số lượng tồn kho phải ≥ 0.', 'error');
      return;
    }
    setSavingStockId(variantId);
    try {
      const res = await productsApi.updateVariantStock(variantId, val);
      toast(res.message || 'Cập nhật tồn kho thành công!', 'success');
      await loadProducts();
    } catch (err) {
      toast(getErrorMessage(err, 'Cập nhật tồn kho thất bại.'), 'error');
    } finally {
      setSavingStockId(null);
    }
  };

  const openAddModal = () => {
    const activeCats = categories.filter((c) => c.trangThai === 'hoat_dong');
    const activeCols = colors.filter((c) => c.trangThai === 'hoat_dong');
    const activeSzs = sizes.filter((s) => s.trangThai === 'hoat_dong');

    setEditingId(null);
    setMaSanPham('');
    setTenSanPham('');
    setDanhMucId(activeCats[0]?.id || categories[0]?.id || 0);
    setNgayNhap(new Date().toISOString().slice(0, 10));
    setTrangThai('hoat_dong');
    setMoTa('');
    setGarmentType('tshirt');
    setVariants([
      {
        id: null,
        mauSacId: activeCols[0]?.id || colors[0]?.id || 0,
        kichThuocId: activeSzs[0]?.id || sizes[0]?.id || 0,
        maSku: '',
        giaBan: '350000',
        giaKhuyenMai: '',
        soLuongTon: '20',
        trangThai: 'hoat_dong',
      },
    ]);
    setImages([]);
    setNewImageUrl('');
    setFormOpen(true);
  };

  const openEditModal = async (productId: number) => {
    try {
      const res = await productsApi.getById(productId, false);
      const p = res.data;
      setEditingId(p.id);
      setMaSanPham(p.maSanPham);
      setTenSanPham(p.tenSanPham);
      setDanhMucId(p.danhMucId);
      setNgayNhap(p.ngayNhap ? String(p.ngayNhap).slice(0, 10) : new Date().toISOString().slice(0, 10));
      setTrangThai(p.trangThai);
      setMoTa(p.moTa || '');
      setGarmentType(inferGarmentType(p.tenSanPham, p.tenDanhMuc));
      setVariants(
        (p.variants || []).map((v) => ({
          id: v.id,
          mauSacId: v.mauSacId,
          kichThuocId: v.kichThuocId,
          maSku: v.maSku,
          giaBan: String(v.giaBan),
          giaKhuyenMai: v.giaKhuyenMai ? String(v.giaKhuyenMai) : '',
          soLuongTon: String(v.soLuongTon),
          trangThai: v.trangThai,
        }))
      );
      setImages((p.images || []).map((i) => i.duongDanHinhAnh));
      setNewImageUrl('');
      setFormOpen(true);
    } catch (err) {
      toast(getErrorMessage(err, 'Không tải được thông tin sản phẩm.'), 'error');
    }
  };

  const addVariantRow = () => {
    const activeCols = colors.filter((c) => c.trangThai === 'hoat_dong');
    const activeSzs = sizes.filter((s) => s.trangThai === 'hoat_dong');
    setVariants((prev) => [
      ...prev,
      {
        id: null,
        mauSacId: activeCols[0]?.id || colors[0]?.id || 0,
        kichThuocId: activeSzs[0]?.id || sizes[0]?.id || 0,
        maSku: '',
        giaBan: '350000',
        giaKhuyenMai: '',
        soLuongTon: '10',
        trangThai: 'hoat_dong',
      },
    ]);
  };

  const updateVariantField = (idx: number, field: keyof VariantDraft, value: string | number) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const removeVariantRow = (idx: number) => {
    if (variants.length <= 1) {
      toast('Phải giữ ít nhất 1 biến thể.', 'warning');
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed]);
    setNewImageUrl('');
  };

  const handleGenSvgImage = () => {
    const col = colors.find((c) => c.id === variants[0]?.mauSacId) || colors[0];
    const dataUri = renderGarmentDataUri(
      garmentType,
      col?.maMau || '#1E3A5F',
      maSanPham || 'N11',
      images.length === 0 ? 'front' : 'detail'
    );
    setImages((prev) => [...prev, dataUri]);
  };

  const handleSaveProduct = async () => {
    if (!maSanPham.trim() || !tenSanPham.trim() || !danhMucId) {
      toast('Vui lòng nhập đầy đủ mã sản phẩm, tên sản phẩm và danh mục.', 'error');
      return;
    }
    const parsedVariants: ProductVariantInput[] = [];
    for (const v of variants) {
      if (!v.maSku.trim() || !v.giaBan || Number(v.giaBan) <= 0) {
        toast('Mỗi biến thể cần có Mã SKU và Giá bán > 0.', 'error');
        return;
      }
      const kmVal = v.giaKhuyenMai.trim() ? Number(v.giaKhuyenMai) : null;
      parsedVariants.push({
        id: v.id,
        mauSacId: Number(v.mauSacId),
        kichThuocId: Number(v.kichThuocId),
        maSku: v.maSku.trim(),
        giaBan: Number(v.giaBan),
        giaKhuyenMai: kmVal && kmVal > 0 ? kmVal : null,
        soLuongTon: Math.max(0, Number(v.soLuongTon) || 0),
        trangThai: v.trangThai,
      });
    }

    setSavingProduct(true);
    try {
      const payload = {
        maSanPham: maSanPham.trim(),
        tenSanPham: tenSanPham.trim(),
        moTa: moTa.trim(),
        danhMucId: Number(danhMucId),
        trangThai,
        ngayNhap: ngayNhap || undefined,
        images,
        variants: parsedVariants,
      };
      const res = editingId
        ? await productsApi.update(editingId, payload)
        : await productsApi.create(payload);
      toast(res.message || 'Lưu sản phẩm thành công!', 'success');
      setFormOpen(false);
      await loadProducts();
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể lưu sản phẩm.'), 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSoftDelete = (p: ProductDetailDto) => {
    confirm({
      title: 'Ngừng kinh doanh sản phẩm',
      message: `Sản phẩm "${p.tenSanPham}" sẽ chuyển sang trạng thái Không hoạt động. Xác nhận?`,
      confirmText: 'Xác nhận',
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await productsApi.softDelete(p.id);
          toast(res.message || 'Đã ngừng kinh doanh sản phẩm.', 'success');
          await loadProducts();
        } catch (err) {
          toast(getErrorMessage(err, 'Thao tác thất bại.'), 'error');
        }
      },
    });
  };

  const handleRestore = async (id: number) => {
    try {
      const res = await productsApi.restore(id);
      toast(res.message || 'Đã khôi phục kinh doanh sản phẩm.', 'success');
      await loadProducts();
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể khôi phục sản phẩm.'), 'error');
    }
  };

  return (
    <>
      <div className="dash-toolbar">
        <div className="dash-filters">
          <input
            type="search"
            className="form-control"
            style={{ width: 240 }}
            placeholder="Tìm tên SP, mã SP, SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-control"
            style={{ width: 200 }}
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.tenDanhMuc}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <PlusIcon /> Thêm sản phẩm mới
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Danh mục</th>
                <th>Biến thể</th>
                <th>Giá bán</th>
                <th>Tổng tồn kho</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    <div className="spinner" />
                    Đang tải danh sách sản phẩm...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Không tìm thấy sản phẩm phù hợp.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <ProductImage
                          src={p.mainImage}
                          alt={p.tenSanPham}
                          productName={p.tenSanPham}
                          categoryName={p.tenDanhMuc}
                          productCode={p.maSanPham}
                          colorHex={p.variants?.[0]?.maMau}
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 8,
                            border: '1px solid var(--border)',
                            objectFit: 'cover',
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <strong>{p.tenSanPham}</strong>
                          <div className="text-muted font-mono" style={{ fontSize: 12 }}>
                            {p.maSanPham}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{p.tenDanhMuc || '—'}</td>
                    <td>{p.variants?.length || 0} biến thể</td>
                    <td className="fw-600 text-accent">{formatVND(p.minPrice)}</td>
                    <td>
                      {p.totalStock <= 5 ? (
                        <span className="badge badge-danger">{p.totalStock} (Thấp)</span>
                      ) : (
                        <span className="fw-600">{p.totalStock}</span>
                      )}
                    </td>
                    <td>
                      {p.trangThai === 'hoat_dong' ? (
                        <span className="badge badge-success">Đang bán</span>
                      ) : (
                        <span className="badge badge-muted">Ngừng KD</span>
                      )}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openStockModal(p.id)}
                      >
                        Tồn kho
                      </button>{' '}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Sửa"
                        onClick={() => openEditModal(p.id)}
                      >
                        <EditIcon />
                      </button>{' '}
                      {isAdmin ? (
                        p.trangThai === 'hoat_dong' ? (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            title="Ngừng kinh doanh"
                            onClick={() => handleSoftDelete(p)}
                          >
                            <TrashIcon />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => handleRestore(p.id)}
                          >
                            Mở bán
                          </button>
                        )
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Stock Update Modal */}
      <Modal
        open={Boolean(stockProduct)}
        title="Cập nhật tồn kho biến thể"
        onClose={() => setStockProduct(null)}
        size="lg"
      >
        {stockProduct ? (
          <>
            <div className="mb-3 fw-600">
              {stockProduct.tenSanPham} ({stockProduct.maSanPham})
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Màu / Size</th>
                    <th>Giá hiện tại</th>
                    <th>Tồn kho mới</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(stockProduct.variants || []).map((v) => (
                    <tr key={v.id}>
                      <td className="font-mono">{v.maSku}</td>
                      <td>
                        {v.tenMau} / {v.tenKichThuoc}
                      </td>
                      <td>{formatVND(v.giaHienTai)}</td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          className="form-control"
                          style={{ width: 95 }}
                          value={stockDrafts[v.id] ?? String(v.soLuongTon)}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({ ...prev, [v.id]: e.target.value }))
                          }
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={savingStockId === v.id}
                          onClick={() => handleSaveVariantStock(v.id)}
                        >
                          {savingStockId === v.id ? '...' : 'Lưu'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </Modal>

      {/* Add / Edit Product Modal */}
      <Modal
        open={formOpen}
        title={editingId ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm mới'}
        onClose={() => !savingProduct && setFormOpen(false)}
        size="xl"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={savingProduct}
              onClick={() => setFormOpen(false)}
            >
              Hủy
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={savingProduct}
              onClick={handleSaveProduct}
            >
              {savingProduct ? 'Đang lưu...' : 'Lưu sản phẩm'}
            </button>
          </>
        }
      >
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Mã sản phẩm *</label>
            <input
              className="form-control"
              placeholder="VD: SP013"
              value={maSanPham}
              onChange={(e) => setMaSanPham(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Tên sản phẩm *</label>
            <input
              className="form-control"
              value={tenSanPham}
              onChange={(e) => setTenSanPham(e.target.value)}
            />
          </div>
        </div>

        <div className="form-row-3">
          <div className="form-group">
            <label className="form-label">Danh mục *</label>
            <select
              className="form-control"
              value={danhMucId}
              onChange={(e) => setDanhMucId(Number(e.target.value))}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.tenDanhMuc}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Ngày nhập</label>
            <input
              type="date"
              className="form-control"
              value={ngayNhap}
              onChange={(e) => setNgayNhap(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Kiểu minh họa SVG mẫu</label>
            <select
              className="form-control"
              value={garmentType}
              onChange={(e) => setGarmentType(e.target.value as GarmentType)}
            >
              {GARMENT_TYPE_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Mô tả sản phẩm</label>
          <textarea
            className="form-control"
            rows={2}
            value={moTa}
            onChange={(e) => setMoTa(e.target.value)}
          />
        </div>

        <div className="flex justify-between items-center mb-2">
          <strong style={{ fontSize: 14 }}>
            Danh sách biến thể (SKU, Màu, Size, Giá bán, Giá KM, Tồn kho) *
          </strong>
          <button type="button" className="btn btn-secondary btn-sm" onClick={addVariantRow}>
            <PlusIcon /> Thêm biến thể
          </button>
        </div>

        <div>
          {variants.map((v, idx) => (
            <div key={idx} className="variant-editor-row">
              <input
                className="form-control"
                placeholder="Mã SKU *"
                value={v.maSku}
                onChange={(e) => updateVariantField(idx, 'maSku', e.target.value)}
              />
              <select
                className="form-control"
                value={v.mauSacId}
                onChange={(e) => updateVariantField(idx, 'mauSacId', Number(e.target.value))}
              >
                {colors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.tenMau}
                  </option>
                ))}
              </select>
              <select
                className="form-control"
                value={v.kichThuocId}
                onChange={(e) => updateVariantField(idx, 'kichThuocId', Number(e.target.value))}
              >
                {sizes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.tenKichThuoc}
                  </option>
                ))}
              </select>
              <input
                type="number"
                className="form-control"
                placeholder="Giá bán *"
                value={v.giaBan}
                onChange={(e) => updateVariantField(idx, 'giaBan', e.target.value)}
              />
              <input
                type="number"
                className="form-control"
                placeholder="Giá KM"
                value={v.giaKhuyenMai}
                onChange={(e) => updateVariantField(idx, 'giaKhuyenMai', e.target.value)}
              />
              <input
                type="number"
                className="form-control"
                placeholder="Tồn *"
                value={v.soLuongTon}
                onChange={(e) => updateVariantField(idx, 'soLuongTon', e.target.value)}
              />
              <button
                type="button"
                className="btn btn-outline-danger btn-icon"
                onClick={() => removeVariantRow(idx)}
              >
                <TrashIcon />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center mt-4 mb-2 flex-wrap gap-2">
          <strong style={{ fontSize: 14 }}>Hình ảnh sản phẩm (URL ảnh)</strong>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleGenSvgImage}>
              Tạo ảnh SVG mẫu
            </button>
          </div>
        </div>

        <div className="flex gap-2 mb-3">
          <input
            className="form-control"
            placeholder="Dán URL hình ảnh (VD: https://cdn.example.com/sp009.jpg hoặc /images/sp/sp009.jpg)"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddImageUrl();
              }
            }}
          />
          <button type="button" className="btn btn-secondary" onClick={handleAddImageUrl}>
            Thêm ảnh
          </button>
        </div>

        <div className="flex gap-2 flex-wrap">
          {images.length === 0 ? (
            <span className="text-muted" style={{ fontSize: 12.5 }}>
              Chưa có ảnh — giao diện sẽ tự hiển thị ảnh minh họa SVG theo màu sắc nếu để trống.
            </span>
          ) : (
            images.map((url, idx) => (
              <div
                key={`${idx}-${url.slice(0, 20)}`}
                style={{
                  position: 'relative',
                  width: 82,
                  height: 82,
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  overflow: 'hidden',
                }}
              >
                <ProductImage
                  src={url}
                  alt={`Ảnh ${idx + 1}`}
                  productName={tenSanPham || 'Sản phẩm'}
                  productCode={maSanPham}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  style={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    border: 'none',
                    background: 'rgba(0,0,0,0.65)',
                    color: '#fff',
                    fontSize: 12,
                  }}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>
      </Modal>
    </>
  );
}
