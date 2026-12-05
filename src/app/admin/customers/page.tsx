'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { OrderStatusBadge } from '@/components/Badges';
import { EditIcon, EyeIcon, LockIcon, PlusIcon, TrashIcon, UnlockIcon } from '@/components/Icons';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, ordersApi, usersApi } from '@/lib/api';
import { isAdminRole, USER_ROLE_LABELS } from '@/lib/enums';
import { formatDate, formatVND } from '@/lib/format';
import type { OrderDetailDto, RecordStatus, UserDto, UserRole } from '@/types/api';

export default function AdminCustomersPage() {
  const { user } = useAuth();
  const { toast, confirm } = useToast();
  const isAdmin = isAdminRole(user?.vaiTro);

  const [list, setList] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<RecordStatus | ''>('');

  // Detail modal
  const [detailUser, setDetailUser] = useState<UserDto | null>(null);
  const [detailOrders, setDetailOrders] = useState<OrderDetailDto[]>([]);

  // Form modal (Admin only)
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);
  const [form, setForm] = useState({
    tenDangNhap: '',
    hoTen: '',
    email: '',
    soDienThoai: '',
    diaChi: '',
    vaiTro: 'khach_hang' as UserRole,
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
      const res = await usersApi.listCustomers({
        keyword: debouncedSearch || undefined,
        trangThai: statusFilter,
      });
      setList(res.data || []);
    } catch (err) {
      toast(getErrorMessage(err, 'Không tải được danh sách khách hàng.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, toast]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const openDetail = async (target: UserDto) => {
    setDetailUser(target);
    try {
      const res = await ordersApi.list({ keyword: target.soDienThoai });
      const matched = (res.data || []).filter(
        (o) => o.khachHangId === target.id || o.soDienThoaiNguoiNhan === target.soDienThoai
      );
      setDetailOrders(matched);
    } catch {
      setDetailOrders([]);
    }
  };

  const openAdd = () => {
    setEditingUser(null);
    setForm({
      tenDangNhap: '',
      hoTen: '',
      email: '',
      soDienThoai: '',
      diaChi: '',
      vaiTro: 'khach_hang',
      matKhau: '',
    });
    setFormOpen(true);
  };

  const openEdit = (target: UserDto) => {
    setEditingUser(target);
    setForm({
      tenDangNhap: target.tenDangNhap,
      hoTen: target.hoTen,
      email: target.email,
      soDienThoai: target.soDienThoai,
      diaChi: target.diaChi || '',
      vaiTro: target.vaiTro,
      matKhau: '',
    });
    setFormOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        tenDangNhap: editingUser ? undefined : form.tenDangNhap.trim(),
        hoTen: form.hoTen.trim(),
        email: form.email.trim(),
        soDienThoai: form.soDienThoai.trim(),
        diaChi: form.diaChi.trim(),
        vaiTro: form.vaiTro,
        matKhau: form.matKhau.trim() || undefined,
      };
      const res = editingUser
        ? await usersApi.update(editingUser.id, payload)
        : await usersApi.create(payload);
      toast(res.message || 'Lưu tài khoản thành công!', 'success');
      setFormOpen(false);
      await loadList();
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể lưu tài khoản.'), 'error');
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

  const handleDelete = (target: UserDto) => {
    confirm({
      title: 'Xóa tài khoản',
      message: `Xác nhận xóa tài khoản "${target.hoTen}" khỏi hệ thống?`,
      confirmText: 'Xóa',
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await usersApi.remove(target.id);
          toast(res.message || 'Đã xóa tài khoản.', 'success');
          await loadList();
        } catch (err) {
          toast(getErrorMessage(err, 'Không thể xóa tài khoản.'), 'error');
        }
      },
    });
  };

  const totalSpend = detailOrders.reduce(
    (s, o) => (o.trangThaiMua !== 'giao_hang_that_bai' ? s + Number(o.tongTien || 0) : s),
    0
  );

  return (
    <>
      <div className="dash-toolbar">
        <div className="dash-filters">
          <input
            type="search"
            className="form-control"
            style={{ width: 250 }}
            placeholder="Tìm họ tên, SĐT, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-control"
            style={{ width: 175 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as RecordStatus | '')}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="hoat_dong">Hoạt động</option>
            <option value="khong_hoat_dong">Bị khóa</option>
          </select>
        </div>
        {isAdmin ? (
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <PlusIcon /> Thêm khách hàng
          </button>
        ) : null}
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Khách hàng</th>
                <th>Liên hệ</th>
                <th>Địa chỉ</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="empty-state">
                    <div className="spinner" />
                    Đang tải danh sách khách hàng...
                  </td>
                </tr>
              ) : list.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state">
                    Không tìm thấy khách hàng phù hợp.
                  </td>
                </tr>
              ) : (
                list.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.hoTen}</strong>
                      <div className="text-muted font-mono" style={{ fontSize: 12 }}>
                        @{c.tenDangNhap}
                      </div>
                    </td>
                    <td>
                      <div>{c.soDienThoai}</div>
                      <small className="text-muted">{c.email}</small>
                    </td>
                    <td>{c.diaChi || '—'}</td>
                    <td>
                      {c.trangThai === 'hoat_dong' ? (
                        <span className="badge badge-success">Hoạt động</span>
                      ) : (
                        <span className="badge badge-danger">Đã khóa</span>
                      )}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Chi tiết"
                        onClick={() => openDetail(c)}
                      >
                        <EyeIcon />
                      </button>{' '}
                      {isAdmin ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            title="Chỉnh sửa"
                            onClick={() => openEdit(c)}
                          >
                            <EditIcon />
                          </button>{' '}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            title={c.trangThai === 'hoat_dong' ? 'Khóa tài khoản' : 'Mở khóa'}
                            onClick={() => handleToggleLock(c.id)}
                          >
                            {c.trangThai === 'hoat_dong' ? <LockIcon /> : <UnlockIcon />}
                          </button>{' '}
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            title="Xóa"
                            onClick={() => handleDelete(c)}
                          >
                            <TrashIcon />
                          </button>
                        </>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Detail Modal */}
      <Modal
        open={Boolean(detailUser)}
        title="Chi tiết tài khoản"
        onClose={() => setDetailUser(null)}
        size="lg"
      >
        {detailUser ? (
          <>
            <div className="mb-3">
              <strong>{detailUser.hoTen}</strong> (@{detailUser.tenDangNhap}) •{' '}
              {USER_ROLE_LABELS[detailUser.vaiTro] || detailUser.vaiTro}
            </div>
            <div className="text-secondary mb-3">
              Email: {detailUser.email} • SĐT: {detailUser.soDienThoai}
              <br />
              Địa chỉ: {detailUser.diaChi || '—'}
            </div>
            <div className="mb-2 fw-700">
              Lịch sử đơn hàng ({detailOrders.length} đơn • Tổng chi tiêu:{' '}
              <span className="text-accent">{formatVND(totalSpend)}</span>)
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã ĐH</th>
                    <th>Ngày đặt</th>
                    <th>Tổng tiền</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {detailOrders.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-muted text-center">
                        Chưa có đơn hàng nào.
                      </td>
                    </tr>
                  ) : (
                    detailOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="font-mono">{o.maDonHang}</td>
                        <td>{formatDate(o.thoiGianDatHang || o.createdAt)}</td>
                        <td className="fw-600">{formatVND(o.tongTien)}</td>
                        <td>
                          <OrderStatusBadge status={o.trangThaiMua} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </Modal>

      {/* Add/Edit Customer Modal */}
      <Modal
        open={formOpen}
        title={editingUser ? 'Cập nhật tài khoản' : 'Tạo tài khoản mới'}
        onClose={() => !saving && setFormOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={() => setFormOpen(false)}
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
              disabled={Boolean(editingUser)}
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
            <label className="form-label">Vai trò</label>
            <select
              className="form-control"
              value={form.vaiTro}
              onChange={(e) => setForm({ ...form, vaiTro: e.target.value as UserRole })}
            >
              <option value="khach_hang">Khách hàng</option>
              <option value="nhan_vien">Nhân viên</option>
              <option value="quan_ly">Quản lý (Admin)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">
              {editingUser ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu (mặc định: 123456)'}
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
