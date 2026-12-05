'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { EditIcon, LockIcon, PlusIcon, TrashIcon, UnlockIcon } from '@/components/Icons';
import { Modal } from '@/components/Modal';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, usersApi } from '@/lib/api';
import type { UserDto, UserRole } from '@/types/api';

export default function AdminStaffPage() {
  const { toast, confirm } = useToast();

  const [list, setList] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserDto | null>(null);
  const [form, setForm] = useState({
    tenDangNhap: '',
    hoTen: '',
    email: '',
    soDienThoai: '',
    diaChi: '',
    vaiTro: 'nhan_vien' as UserRole,
    matKhau: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await usersApi.listStaff({
        keyword: debouncedSearch || undefined,
        vaiTro: roleFilter,
      });
      setList(res.data || []);
    } catch (err) {
      toast(getErrorMessage(err, 'Không tải được danh sách nhân viên.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, roleFilter, toast]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      tenDangNhap: '',
      hoTen: '',
      email: '',
      soDienThoai: '',
      diaChi: '',
      vaiTro: 'nhan_vien',
      matKhau: '',
    });
    setModalOpen(true);
  };

  const openEdit = (s: UserDto) => {
    setEditing(s);
    setForm({
      tenDangNhap: s.tenDangNhap,
      hoTen: s.hoTen,
      email: s.email,
      soDienThoai: s.soDienThoai,
      diaChi: s.diaChi || '',
      vaiTro: s.vaiTro,
      matKhau: '',
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        tenDangNhap: editing ? undefined : form.tenDangNhap.trim(),
        hoTen: form.hoTen.trim(),
        email: form.email.trim(),
        soDienThoai: form.soDienThoai.trim(),
        diaChi: form.diaChi.trim(),
        vaiTro: form.vaiTro,
        matKhau: form.matKhau.trim() || undefined,
      };
      if (editing) {
        await usersApi.update(editing.id, payload);
        if (editing.vaiTro !== form.vaiTro) {
          await usersApi.updateRole(editing.id, form.vaiTro);
        }
        toast('Cập nhật nhân viên & phân quyền thành công!', 'success');
      } else {
        const res = await usersApi.create(payload);
        toast(res.message || 'Tạo tài khoản nhân viên thành công!', 'success');
      }
      setModalOpen(false);
      await loadList();
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể lưu tài khoản nhân viên.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLock = async (id: number) => {
    try {
      const res = await usersApi.toggleLock(id);
      toast(res.message || 'Đã cập nhật trạng thái tài khoản.', 'success');
      await loadList();
    } catch (err) {
      toast(getErrorMessage(err, 'Thao tác thất bại.'), 'error');
    }
  };

  const handleDelete = (s: UserDto) => {
    confirm({
      title: 'Xóa tài khoản nhân viên',
      message: `Xác nhận xóa tài khoản "${s.hoTen}" (@${s.tenDangNhap}) khỏi hệ thống?`,
      confirmText: 'Xóa',
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await usersApi.remove(s.id);
          toast(res.message || 'Đã xóa tài khoản.', 'success');
          await loadList();
        } catch (err) {
          toast(getErrorMessage(err, 'Không thể xóa tài khoản.'), 'error');
        }
      },
    });
  };

  return (
    <>
      <div className="dash-toolbar">
        <div className="dash-filters">
          <input
            type="search"
            className="form-control"
            style={{ width: 250 }}
            placeholder="Tìm họ tên, tên ĐN, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-control"
            style={{ width: 175 }}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as UserRole | '')}
          >
            <option value="">Tất cả vai trò</option>
            <option value="quan_ly">Quản lý (Admin)</option>
            <option value="nhan_vien">Nhân viên</option>
          </select>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <PlusIcon /> Thêm nhân viên mới
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Họ tên / Tài khoản</th>
                <th>Email &amp; SĐT</th>
                <th>Địa chỉ</th>
                <th>Vai trò (Phân quyền)</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    <div className="spinner" />
                    Đang tải danh sách nhân viên...
                  </td>
                </tr>
              ) : list.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    Không tìm thấy nhân viên phù hợp.
                  </td>
                </tr>
              ) : (
                list.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.hoTen}</strong>
                      <div className="text-muted font-mono" style={{ fontSize: 12 }}>
                        @{s.tenDangNhap}
                      </div>
                    </td>
                    <td>
                      <div>{s.email}</div>
                      <small className="text-muted">{s.soDienThoai}</small>
                    </td>
                    <td>{s.diaChi || '—'}</td>
                    <td>
                      {s.vaiTro === 'quan_ly' ? (
                        <span className="badge badge-accent">Quản lý (Admin)</span>
                      ) : (
                        <span className="badge badge-info">Nhân viên</span>
                      )}
                    </td>
                    <td>
                      {s.trangThai === 'hoat_dong' ? (
                        <span className="badge badge-success">Hoạt động</span>
                      ) : (
                        <span className="badge badge-danger">Đã khóa</span>
                      )}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEdit(s)}
                      >
                        <EditIcon /> Phân quyền
                      </button>{' '}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleToggleLock(s.id)}
                      >
                        {s.trangThai === 'hoat_dong' ? <LockIcon /> : <UnlockIcon />}
                      </button>{' '}
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => handleDelete(s)}
                      >
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Cập nhật & Phân quyền nhân viên' : 'Tạo tài khoản nhân viên'}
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
              {saving ? 'Đang lưu...' : 'Lưu tài khoản'}
            </button>
          </>
        }
      >
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Tên đăng nhập *</label>
            <input
              className="form-control"
              disabled={Boolean(editing)}
              value={form.tenDangNhap}
              onChange={(e) => setForm({ ...form, tenDangNhap: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Họ và tên *</label>
            <input
              className="form-control"
              value={form.hoTen}
              onChange={(e) => setForm({ ...form, hoTen: e.target.value })}
            />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input
              type="email"
              className="form-control"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Số điện thoại *</label>
            <input
              className="form-control"
              value={form.soDienThoai}
              onChange={(e) => setForm({ ...form, soDienThoai: e.target.value })}
            />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Địa chỉ</label>
          <input
            className="form-control"
            value={form.diaChi}
            onChange={(e) => setForm({ ...form, diaChi: e.target.value })}
          />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Vai trò (Phân quyền)</label>
            <select
              className="form-control"
              value={form.vaiTro}
              onChange={(e) => setForm({ ...form, vaiTro: e.target.value as UserRole })}
            >
              <option value="quan_ly">Quản lý (Admin)</option>
              <option value="nhan_vien">Nhân viên</option>
              <option value="khach_hang">Khách hàng</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">
              {editing ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu (mặc định: 123456)'}
            </label>
            <input
              type="password"
              className="form-control"
              placeholder="Tối thiểu 6 ký tự"
              value={form.matKhau}
              onChange={(e) => setForm({ ...form, matKhau: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
