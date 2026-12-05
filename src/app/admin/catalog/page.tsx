'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { EditIcon, PlusIcon, TrashIcon } from '@/components/Icons';
import { Modal } from '@/components/Modal';
import { useToast } from '@/contexts/ToastContext';
import { catalogApi, getErrorMessage } from '@/lib/api';
import type { CategoryDto, ColorDto, RecordStatus, SizeDto } from '@/types/api';

type AttrTab = 'categories' | 'colors' | 'sizes';

export default function AdminCatalogPage() {
  const { toast, confirm } = useToast();
  const [tab, setTab] = useState<AttrTab>('categories');
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [colors, setColors] = useState<ColorDto[]>([]);
  const [sizes, setSizes] = useState<SizeDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<AttrTab>('categories');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [hex, setHex] = useState('#1E3A5F');
  const [orderNum, setOrderNum] = useState('1');
  const [status, setStatus] = useState<RecordStatus>('hoat_dong');
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, mRes, sRes] = await Promise.all([
        catalogApi.listCategories(),
        catalogApi.listColors(),
        catalogApi.listSizes(),
      ]);
      setCategories(cRes.data || []);
      setColors(mRes.data || []);
      setSizes(sRes.data || []);
    } catch (err) {
      toast(getErrorMessage(err, 'Không tải được danh mục và thuộc tính.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openAdd = () => {
    setModalTab(tab);
    setEditingId(null);
    setName('');
    setDesc('');
    setHex('#1E3A5F');
    setOrderNum(String(sizes.length + 1));
    setStatus('hoat_dong');
    setModalOpen(true);
  };

  const openEditCategory = (c: CategoryDto) => {
    setModalTab('categories');
    setEditingId(c.id);
    setName(c.tenDanhMuc);
    setDesc(c.moTa || '');
    setStatus(c.trangThai);
    setModalOpen(true);
  };

  const openEditColor = (m: ColorDto) => {
    setModalTab('colors');
    setEditingId(m.id);
    setName(m.tenMau);
    setHex(m.maMau || '#1E3A5F');
    setStatus(m.trangThai);
    setModalOpen(true);
  };

  const openEditSize = (s: SizeDto) => {
    setModalTab('sizes');
    setEditingId(s.id);
    setName(s.tenKichThuoc);
    setOrderNum(String(s.thuTuHienThi));
    setStatus(s.trangThai);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast('Vui lòng nhập tên.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (modalTab === 'categories') {
        const body = { tenDanhMuc: name.trim(), moTa: desc.trim(), trangThai: status };
        const res = editingId
          ? await catalogApi.updateCategory(editingId, body)
          : await catalogApi.createCategory(body);
        toast(res.message || 'Lưu danh mục thành công!', 'success');
      } else if (modalTab === 'colors') {
        const body = { tenMau: name.trim(), maMau: hex.trim(), trangThai: status };
        const res = editingId
          ? await catalogApi.updateColor(editingId, body)
          : await catalogApi.createColor(body);
        toast(res.message || 'Lưu màu sắc thành công!', 'success');
      } else {
        const body = {
          tenKichThuoc: name.trim(),
          thuTuHienThi: Number(orderNum) || 0,
          trangThai: status,
        };
        const res = editingId
          ? await catalogApi.updateSize(editingId, body)
          : await catalogApi.createSize(body);
        toast(res.message || 'Lưu kích thước thành công!', 'success');
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể lưu thay đổi.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (kind: AttrTab, id: number, label: string) => {
    confirm({
      title: `Xóa ${kind === 'categories' ? 'danh mục' : kind === 'colors' ? 'màu sắc' : 'kích thước'}`,
      message: `Bạn có chắc chắn muốn xóa "${label}"?`,
      confirmText: 'Xóa',
      isDanger: true,
      onConfirm: async () => {
        try {
          if (kind === 'categories') await catalogApi.deleteCategory(id);
          else if (kind === 'colors') await catalogApi.deleteColor(id);
          else await catalogApi.deleteSize(id);
          toast('Đã xóa thành công.', 'success');
          await loadAll();
        } catch (err) {
          toast(getErrorMessage(err, 'Không thể xóa bản ghi này.'), 'error');
        }
      },
    });
  };

  const modalTitle =
    modalTab === 'categories'
      ? editingId
        ? 'Cập nhật danh mục'
        : 'Thêm danh mục mới'
      : modalTab === 'colors'
        ? editingId
          ? 'Cập nhật màu sắc'
          : 'Thêm màu sắc mới'
        : editingId
          ? 'Cập nhật kích thước'
          : 'Thêm kích thước mới';

  return (
    <>
      <div className="dash-toolbar">
        <div className="tab-bar" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`tab-btn${tab === 'categories' ? ' active' : ''}`}
            onClick={() => setTab('categories')}
          >
            Danh mục sản phẩm ({categories.length})
          </button>
          <button
            type="button"
            className={`tab-btn${tab === 'colors' ? ' active' : ''}`}
            onClick={() => setTab('colors')}
          >
            Màu sắc ({colors.length})
          </button>
          <button
            type="button"
            className={`tab-btn${tab === 'sizes' ? ' active' : ''}`}
            onClick={() => setTab('sizes')}
          >
            Kích thước ({sizes.length})
          </button>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <PlusIcon /> Thêm mới
        </button>
      </div>

      {loading ? (
        <div className="card empty-state">
          <div className="spinner" />
          <p>Đang tải dữ liệu...</p>
        </div>
      ) : tab === 'categories' ? (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên danh mục</th>
                  <th>Mô tả</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td>{c.id}</td>
                    <td>
                      <strong>{c.tenDanhMuc}</strong>
                    </td>
                    <td>{c.moTa || '—'}</td>
                    <td>
                      {c.trangThai === 'hoat_dong' ? (
                        <span className="badge badge-success">Hoạt động</span>
                      ) : (
                        <span className="badge badge-muted">Ẩn</span>
                      )}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditCategory(c)}
                      >
                        <EditIcon />
                      </button>{' '}
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => handleDelete('categories', c.id, c.tenDanhMuc)}
                      >
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'colors' ? (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Màu hiển thị</th>
                  <th>Tên màu</th>
                  <th>Mã Hex</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {colors.map((m) => (
                  <tr key={m.id}>
                    <td>{m.id}</td>
                    <td>
                      <span
                        className="color-dot"
                        style={{ width: 22, height: 22, background: m.maMau }}
                      />
                    </td>
                    <td>
                      <strong>{m.tenMau}</strong>
                    </td>
                    <td className="font-mono">{m.maMau}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditColor(m)}
                      >
                        <EditIcon />
                      </button>{' '}
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => handleDelete('colors', m.id, m.tenMau)}
                      >
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên kích thước</th>
                  <th>Thứ tự hiển thị</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {sizes.map((s) => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>
                      <strong>{s.tenKichThuoc}</strong>
                    </td>
                    <td>{s.thuTuHienThi}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditSize(s)}
                      >
                        <EditIcon />
                      </button>{' '}
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => handleDelete('sizes', s.id, s.tenKichThuoc)}
                      >
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={modalTitle}
        onClose={() => !saving && setModalOpen(false)}
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={() => setModalOpen(false)}
            >
              Hủy
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={saving}
              onClick={handleSave}
            >
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
          </>
        }
      >
        {modalTab === 'categories' ? (
          <>
            <div className="form-group">
              <label className="form-label">Tên danh mục *</label>
              <input
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Mô tả</label>
              <textarea
                className="form-control"
                rows={2}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Trạng thái</label>
              <select
                className="form-control"
                value={status}
                onChange={(e) => setStatus(e.target.value as RecordStatus)}
              >
                <option value="hoat_dong">Hoạt động</option>
                <option value="khong_hoat_dong">Ẩn / Không hoạt động</option>
              </select>
            </div>
          </>
        ) : modalTab === 'colors' ? (
          <>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Tên màu *</label>
                <input
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Chọn màu (Hex) *</label>
                <input
                  type="color"
                  className="form-control"
                  style={{ height: 40, padding: 4 }}
                  value={hex}
                  onChange={(e) => setHex(e.target.value)}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tên kích thước *</label>
              <input
                className="form-control"
                placeholder="VD: 3XL"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Thứ tự hiển thị</label>
              <input
                type="number"
                className="form-control"
                value={orderNum}
                onChange={(e) => setOrderNum(e.target.value)}
              />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
