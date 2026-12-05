'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { EditIcon, PlusIcon, TrashIcon } from '@/components/Icons';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, promotionsApi } from '@/lib/api';
import { isAdminRole } from '@/lib/enums';
import { formatDate, getPromotionValidity } from '@/lib/format';
import type { PromotionDto, RecordStatus } from '@/types/api';

export default function AdminPromotionsPage() {
  const { user } = useAuth();
  const { toast, confirm } = useToast();
  const isAdmin = isAdminRole(user?.vaiTro);

  const [list, setList] = useState<PromotionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    maKhuyenMai: '',
    tenKhuyenMai: '',
    phanTramKhuyenMai: '10',
    ngayBatDau: new Date().toISOString().slice(0, 10),
    ngayKetThuc: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    moTa: '',
    trangThai: 'hoat_dong' as RecordStatus,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await promotionsApi.listAll({ keyword: debouncedSearch || undefined });
      setList(res.data || []);
    } catch (err) {
      toast(getErrorMessage(err, 'Không tải được danh sách khuyến mãi.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, toast]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      maKhuyenMai: '',
      tenKhuyenMai: '',
      phanTramKhuyenMai: '10',
      ngayBatDau: new Date().toISOString().slice(0, 10),
      ngayKetThuc: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      moTa: '',
      trangThai: 'hoat_dong',
    });
    setModalOpen(true);
  };

  const openEdit = (km: PromotionDto) => {
    setEditingId(km.id);
    setForm({
      maKhuyenMai: km.maKhuyenMai,
      tenKhuyenMai: km.tenKhuyenMai,
      phanTramKhuyenMai: String(km.phanTramKhuyenMai),
      ngayBatDau: String(km.ngayBatDau || '').slice(0, 10),
      ngayKetThuc: String(km.ngayKetThuc || '').slice(0, 10),
      moTa: km.moTa || '',
      trangThai: km.trangThai,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.maKhuyenMai.trim() || !form.tenKhuyenMai.trim()) {
      toast('Vui lòng nhập đầy đủ mã và tên chương trình khuyến mãi.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        maKhuyenMai: form.maKhuyenMai.trim().toUpperCase(),
        tenKhuyenMai: form.tenKhuyenMai.trim(),
        phanTramKhuyenMai: Number(form.phanTramKhuyenMai),
        ngayBatDau: form.ngayBatDau,
        ngayKetThuc: form.ngayKetThuc,
        moTa: form.moTa.trim(),
        trangThai: form.trangThai,
      };
      const res = editingId
        ? await promotionsApi.update(editingId, payload)
        : await promotionsApi.create(payload);
      toast(res.message || 'Lưu khuyến mãi thành công!', 'success');
      setModalOpen(false);
      await loadList();
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể lưu khuyến mãi.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: number) => {
    try {
      const res = await promotionsApi.toggle(id);
      toast(res.message || 'Đã cập nhật trạng thái khuyến mãi.', 'success');
      await loadList();
    } catch (err) {
      toast(getErrorMessage(err, 'Thao tác thất bại.'), 'error');
    }
  };

  const handleDelete = (km: PromotionDto) => {
    confirm({
      title: 'Xóa khuyến mãi',
      message: `Bạn có chắc chắn muốn xóa chương trình "${km.tenKhuyenMai}" (${km.maKhuyenMai})?`,
      confirmText: 'Xóa',
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await promotionsApi.remove(km.id);
          toast(res.message || 'Đã xóa khuyến mãi.', 'success');
          await loadList();
        } catch (err) {
          toast(getErrorMessage(err, 'Không thể xóa khuyến mãi.'), 'error');
        }
      },
    });
  };

  return (
    <>
      <div className="dash-toolbar">
        <input
          type="search"
          className="form-control"
          style={{ width: 260 }}
          placeholder="Tìm tên hoặc mã khuyến mãi..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <PlusIcon /> Thêm khuyến mãi
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã KM</th>
                <th>Tên chương trình</th>
                <th>Giảm (%)</th>
                <th>Thời gian áp dụng</th>
                <th>Hiệu lực</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    <div className="spinner" />
                    Đang tải danh sách khuyến mãi...
                  </td>
                </tr>
              ) : list.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    Không tìm thấy khuyến mãi phù hợp.
                  </td>
                </tr>
              ) : (
                list.map((km) => {
                  const validity = getPromotionValidity(km);
                  return (
                    <tr key={km.id}>
                      <td>
                        <span className="badge badge-accent font-mono">{km.maKhuyenMai}</span>
                      </td>
                      <td>
                        <strong>{km.tenKhuyenMai}</strong>
                        <div className="text-muted" style={{ fontSize: 12 }}>
                          {km.moTa}
                        </div>
                      </td>
                      <td className="fw-700 text-accent">-{km.phanTramKhuyenMai}%</td>
                      <td>
                        {formatDate(km.ngayBatDau)} → {formatDate(km.ngayKetThuc)}
                      </td>
                      <td>
                        {validity.valid ? (
                          <span className="badge badge-success">{validity.reason}</span>
                        ) : (
                          <span className="badge badge-muted">{validity.reason}</span>
                        )}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEdit(km)}
                        >
                          <EditIcon />
                        </button>{' '}
                        {isAdmin ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleToggle(km.id)}
                            >
                              {km.trangThai === 'hoat_dong' ? 'Ngừng' : 'Kích hoạt'}
                            </button>{' '}
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDelete(km)}
                            >
                              <TrashIcon />
                            </button>
                          </>
                        ) : null}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Cập nhật khuyến mãi' : 'Thêm khuyến mãi mới'}
        onClose={() => !saving && setModalOpen(false)}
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
              {saving ? 'Đang lưu...' : 'Lưu khuyến mãi'}
            </button>
          </>
        }
      >
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Mã khuyến mãi *</label>
            <input
              className="form-control"
              placeholder="VD: YEAREND20"
              value={form.maKhuyenMai}
              onChange={(e) => setForm({ ...form, maKhuyenMai: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Phần trăm giảm (%) *</label>
            <input
              type="number"
              min={1}
              max={90}
              className="form-control"
              value={form.phanTramKhuyenMai}
              onChange={(e) => setForm({ ...form, phanTramKhuyenMai: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Tên chương trình *</label>
          <input
            className="form-control"
            value={form.tenKhuyenMai}
            onChange={(e) => setForm({ ...form, tenKhuyenMai: e.target.value })}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Ngày bắt đầu *</label>
            <input
              type="date"
              className="form-control"
              value={form.ngayBatDau}
              onChange={(e) => setForm({ ...form, ngayBatDau: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Ngày kết thúc *</label>
            <input
              type="date"
              className="form-control"
              value={form.ngayKetThuc}
              onChange={(e) => setForm({ ...form, ngayKetThuc: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Mô tả</label>
          <textarea
            className="form-control"
            rows={2}
            value={form.moTa}
            onChange={(e) => setForm({ ...form, moTa: e.target.value })}
          />
        </div>
      </Modal>
    </>
  );
}
