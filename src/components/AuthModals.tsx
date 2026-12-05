'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { authApi, getErrorMessage, getFieldErrors } from '@/lib/api';
import { USER_ROLE_LABELS } from '@/lib/enums';

export function AuthModals() {
  const router = useRouter();
  const { user, activeModal, openLogin, openRegister, closeModal, loginSuccess, refreshUser } =
    useAuth();
  const { toast } = useToast();

  // ---- Login state ----
  const [identifier, setIdentifier] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});
  const [loginBanner, setLoginBanner] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // ---- Register state ----
  const [regForm, setRegForm] = useState({
    tenDangNhap: '',
    hoTen: '',
    email: '',
    soDienThoai: '',
    diaChi: '',
    ngaySinh: '',
    matKhau: '',
    xacNhanMatKhau: '',
  });
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [regBanner, setRegBanner] = useState('');
  const [regBusy, setRegBusy] = useState(false);

  // ---- Profile state ----
  const [profileTab, setProfileTab] = useState<'info' | 'password'>('info');
  const [profForm, setProfForm] = useState({
    hoTen: '',
    soDienThoai: '',
    email: '',
    ngaySinh: '',
    diaChi: '',
  });
  const [passForm, setPassForm] = useState({
    matKhauCu: '',
    matKhauMoi: '',
    xacNhanMatKhauMoi: '',
  });
  const [profBusy, setProfBusy] = useState(false);

  useEffect(() => {
    if (activeModal === 'login') {
      setLoginErrors({});
      setLoginBanner('');
    } else if (activeModal === 'register') {
      setRegErrors({});
      setRegBanner('');
    } else if (activeModal === 'profile' && user) {
      setProfileTab('info');
      setProfForm({
        hoTen: user.hoTen || '',
        soDienThoai: user.soDienThoai || '',
        email: user.email || '',
        ngaySinh: user.ngaySinh ? String(user.ngaySinh).slice(0, 10) : '',
        diaChi: user.diaChi || '',
      });
      setPassForm({ matKhauCu: '', matKhauMoi: '', xacNhanMatKhauMoi: '' });
    }
  }, [activeModal, user]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!identifier.trim()) errs.identifier = 'Không được để trống trường này';
    if (!loginPass) errs.matKhau = 'Không được để trống trường này';
    if (Object.keys(errs).length > 0) {
      setLoginErrors(errs);
      setLoginBanner('Vui lòng nhập đầy đủ thông tin đăng nhập.');
      return;
    }

    setLoginBusy(true);
    setLoginErrors({});
    setLoginBanner('');
    try {
      const res = await authApi.login({
        identifier: identifier.trim(),
        matKhau: loginPass,
      });
      toast(res.message || 'Đăng nhập thành công!', 'success');
      loginSuccess(res.data);
      if (res.data.redirectView === 'dashboard') {
        router.push('/admin/overview');
      }
    } catch (err) {
      const msg = getErrorMessage(err, 'Đăng nhập thất bại.');
      setLoginErrors(getFieldErrors(err));
      setLoginBanner(msg);
      toast(msg, 'error');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegErrors({});
    setRegBanner('');

    if (regForm.matKhau !== regForm.xacNhanMatKhau) {
      setRegErrors({ xacNhanMatKhau: 'Mật khẩu xác nhận không khớp.' });
      setRegBanner('Mật khẩu xác nhận không khớp.');
      return;
    }

    setRegBusy(true);
    try {
      const res = await authApi.register({
        tenDangNhap: regForm.tenDangNhap.trim(),
        hoTen: regForm.hoTen.trim(),
        email: regForm.email.trim(),
        soDienThoai: regForm.soDienThoai.trim(),
        diaChi: regForm.diaChi.trim() || undefined,
        ngaySinh: regForm.ngaySinh || undefined,
        matKhau: regForm.matKhau,
        xacNhanMatKhau: regForm.xacNhanMatKhau,
      });
      toast(res.message || 'Đăng ký tài khoản thành công!', 'success');
      setIdentifier(regForm.tenDangNhap.trim());
      setLoginPass('');
      openLogin();
    } catch (err) {
      const msg = getErrorMessage(err, 'Đăng ký thất bại.');
      setRegErrors(getFieldErrors(err));
      setRegBanner(msg);
      toast(msg, 'error');
    } finally {
      setRegBusy(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfBusy(true);
    try {
      const res = await authApi.updateProfile({
        hoTen: profForm.hoTen.trim(),
        soDienThoai: profForm.soDienThoai.trim(),
        email: profForm.email.trim(),
        ngaySinh: profForm.ngaySinh || undefined,
        diaChi: profForm.diaChi.trim() || undefined,
      });
      toast(res.message || 'Cập nhật hồ sơ thành công!', 'success');
      await refreshUser();
      closeModal();
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể cập nhật thông tin.'), 'error');
    } finally {
      setProfBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passForm.matKhauMoi !== passForm.xacNhanMatKhauMoi) {
      toast('Mật khẩu mới nhập lại không khớp.', 'error');
      return;
    }
    setProfBusy(true);
    try {
      const res = await authApi.changePassword({
        matKhauCu: passForm.matKhauCu,
        matKhauMoi: passForm.matKhauMoi,
      });
      toast(res.message || 'Đổi mật khẩu thành công!', 'success');
      closeModal();
    } catch (err) {
      toast(getErrorMessage(err, 'Không thể đổi mật khẩu.'), 'error');
    } finally {
      setProfBusy(false);
    }
  };

  const fillDemo = (acc: string) => {
    setIdentifier(acc);
    setLoginPass('123456');
    setLoginErrors({});
    setLoginBanner('');
  };

  return (
    <>
      {/* Login Modal */}
      <Modal
        open={activeModal === 'login'}
        title="Đăng nhập hệ thống"
        onClose={closeModal}
        size="sm"
      >
        <form onSubmit={handleLoginSubmit} noValidate>
          <div className="form-group">
            <label className="form-label">
              Email hoặc Tên đăng nhập <span className="req">*</span>
            </label>
            <input
              type="text"
              className={`form-control${loginErrors.identifier ? ' is-invalid' : ''}`}
              placeholder="VD: admin, nv_lan, khach_minh"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
            {loginErrors.identifier ? (
              <div className="field-error">{loginErrors.identifier}</div>
            ) : null}
          </div>
          <div className="form-group">
            <label className="form-label">
              Mật khẩu <span className="req">*</span>
            </label>
            <input
              type="password"
              className={`form-control${loginErrors.matKhau ? ' is-invalid' : ''}`}
              placeholder="Nhập mật khẩu (mặc định: 123456)"
              value={loginPass}
              onChange={(e) => setLoginPass(e.target.value)}
            />
            {loginErrors.matKhau ? (
              <div className="field-error">{loginErrors.matKhau}</div>
            ) : null}
          </div>
          {loginBanner ? (
            <div
              className="field-error mb-3"
              style={{
                padding: '10px 12px',
                background: 'var(--danger-bg)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              {loginBanner}
            </div>
          ) : null}
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={loginBusy}
          >
            {loginBusy ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
        <div className="text-center mt-3" style={{ fontSize: 13 }}>
          Chưa có tài khoản?{' '}
          <button
            type="button"
            className="text-accent fw-600"
            style={{ background: 'none', border: 'none', padding: 0 }}
            onClick={() => openRegister()}
          >
            Đăng ký ngay
          </button>
        </div>
      </Modal>

      {/* Register Modal */}
      <Modal
        open={activeModal === 'register'}
        title="Đăng ký tài khoản khách hàng"
        onClose={closeModal}
      >
        <form onSubmit={handleRegisterSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Tên đăng nhập <span className="req">*</span>
              </label>
              <input
                type="text"
                className={`form-control${regErrors.tenDangNhap ? ' is-invalid' : ''}`}
                placeholder="VD: nguyenvana (4-30 ký tự)"
                value={regForm.tenDangNhap}
                onChange={(e) => setRegForm({ ...regForm, tenDangNhap: e.target.value })}
              />
              {regErrors.tenDangNhap ? (
                <div className="field-error">{regErrors.tenDangNhap}</div>
              ) : null}
            </div>
            <div className="form-group">
              <label className="form-label">
                Họ và tên <span className="req">*</span>
              </label>
              <input
                type="text"
                className={`form-control${regErrors.hoTen ? ' is-invalid' : ''}`}
                placeholder="Nguyễn Văn A"
                value={regForm.hoTen}
                onChange={(e) => setRegForm({ ...regForm, hoTen: e.target.value })}
              />
              {regErrors.hoTen ? <div className="field-error">{regErrors.hoTen}</div> : null}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Email <span className="req">*</span>
              </label>
              <input
                type="email"
                className={`form-control${regErrors.email ? ' is-invalid' : ''}`}
                placeholder="email@example.com"
                value={regForm.email}
                onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
              />
              {regErrors.email ? <div className="field-error">{regErrors.email}</div> : null}
            </div>
            <div className="form-group">
              <label className="form-label">
                Số điện thoại <span className="req">*</span>
              </label>
              <input
                type="text"
                className={`form-control${regErrors.soDienThoai ? ' is-invalid' : ''}`}
                placeholder="09xxxxxxxx"
                value={regForm.soDienThoai}
                onChange={(e) => setRegForm({ ...regForm, soDienThoai: e.target.value })}
              />
              {regErrors.soDienThoai ? (
                <div className="field-error">{regErrors.soDienThoai}</div>
              ) : null}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Địa chỉ</label>
              <input
                type="text"
                className="form-control"
                placeholder="Số nhà, đường, quận/huyện, thành phố"
                value={regForm.diaChi}
                onChange={(e) => setRegForm({ ...regForm, diaChi: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Ngày sinh</label>
              <input
                type="date"
                className="form-control"
                value={regForm.ngaySinh}
                onChange={(e) => setRegForm({ ...regForm, ngaySinh: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Mật khẩu <span className="req">*</span>
              </label>
              <input
                type="password"
                className={`form-control${regErrors.matKhau ? ' is-invalid' : ''}`}
                placeholder="Tối thiểu 6 ký tự"
                value={regForm.matKhau}
                onChange={(e) => setRegForm({ ...regForm, matKhau: e.target.value })}
              />
              {regErrors.matKhau ? <div className="field-error">{regErrors.matKhau}</div> : null}
            </div>
            <div className="form-group">
              <label className="form-label">
                Xác nhận mật khẩu <span className="req">*</span>
              </label>
              <input
                type="password"
                className={`form-control${regErrors.xacNhanMatKhau ? ' is-invalid' : ''}`}
                placeholder="Nhập lại mật khẩu"
                value={regForm.xacNhanMatKhau}
                onChange={(e) => setRegForm({ ...regForm, xacNhanMatKhau: e.target.value })}
              />
              {regErrors.xacNhanMatKhau ? (
                <div className="field-error">{regErrors.xacNhanMatKhau}</div>
              ) : null}
            </div>
          </div>

          {regBanner ? (
            <div
              className="field-error mb-3"
              style={{
                padding: '10px 12px',
                background: 'var(--danger-bg)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              {regBanner}
            </div>
          ) : null}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={regBusy}
          >
            {regBusy ? 'Đang đăng ký...' : 'Đăng ký tài khoản'}
          </button>
        </form>

        <div className="text-center mt-3" style={{ fontSize: 13 }}>
          Đã có tài khoản?{' '}
          <button
            type="button"
            className="text-accent fw-600"
            style={{ background: 'none', border: 'none', padding: 0 }}
            onClick={() => openLogin()}
          >
            Đăng nhập
          </button>
        </div>
      </Modal>

      {/* Profile Modal */}
      <Modal
        open={activeModal === 'profile' && Boolean(user)}
        title="Quản lý thông tin cá nhân"
        onClose={closeModal}
      >
        {user ? (
          <>
            <div className="tab-bar">
              <button
                type="button"
                className={`tab-btn${profileTab === 'info' ? ' active' : ''}`}
                onClick={() => setProfileTab('info')}
              >
                Thông tin cá nhân
              </button>
              <button
                type="button"
                className={`tab-btn${profileTab === 'password' ? ' active' : ''}`}
                onClick={() => setProfileTab('password')}
              >
                Đổi mật khẩu
              </button>
            </div>

            {profileTab === 'info' ? (
              <div>
                <div className="mb-3">
                  <span className="badge badge-accent">
                    {USER_ROLE_LABELS[user.vaiTro] || user.vaiTro}
                  </span>{' '}
                  <span className="text-muted">
                    • Tên ĐN: <strong>{user.tenDangNhap}</strong>
                  </span>
                </div>
                <form onSubmit={handleProfileSave}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Họ và tên *</label>
                      <input
                        className="form-control"
                        required
                        value={profForm.hoTen}
                        onChange={(e) => setProfForm({ ...profForm, hoTen: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Số điện thoại *</label>
                      <input
                        className="form-control"
                        required
                        value={profForm.soDienThoai}
                        onChange={(e) => setProfForm({ ...profForm, soDienThoai: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Email *</label>
                      <input
                        type="email"
                        className="form-control"
                        required
                        value={profForm.email}
                        onChange={(e) => setProfForm({ ...profForm, email: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Ngày sinh</label>
                      <input
                        type="date"
                        className="form-control"
                        value={profForm.ngaySinh}
                        onChange={(e) => setProfForm({ ...profForm, ngaySinh: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Địa chỉ giao hàng mặc định</label>
                    <input
                      className="form-control"
                      value={profForm.diaChi}
                      onChange={(e) => setProfForm({ ...profForm, diaChi: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={profBusy}>
                    {profBusy ? 'Đang lưu...' : 'Lưu thông tin'}
                  </button>
                </form>
              </div>
            ) : (
              <form onSubmit={handleChangePassword}>
                <div className="form-group">
                  <label className="form-label">Mật khẩu hiện tại *</label>
                  <input
                    type="password"
                    className="form-control"
                    required
                    value={passForm.matKhauCu}
                    onChange={(e) => setPassForm({ ...passForm, matKhauCu: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Mật khẩu mới *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Tối thiểu 6 ký tự"
                    required
                    value={passForm.matKhauMoi}
                    onChange={(e) => setPassForm({ ...passForm, matKhauMoi: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Nhập lại mật khẩu mới *</label>
                  <input
                    type="password"
                    className="form-control"
                    required
                    value={passForm.xacNhanMatKhauMoi}
                    onChange={(e) =>
                      setPassForm({ ...passForm, xacNhanMatKhauMoi: e.target.value })
                    }
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={profBusy}>
                  {profBusy ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
                </button>
              </form>
            )}
          </>
        ) : null}
      </Modal>
    </>
  );
}
