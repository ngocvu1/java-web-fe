'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BoxIcon,
  ChartIcon,
  DashboardIcon,
  LogoutIcon,
  PercentIcon,
  ReceiptIcon,
  ShieldIcon,
  StoreIcon,
  TagIcon,
  TruckIcon,
  UserIcon,
  UsersIcon,
} from '@/components/Icons';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { isAdminRole, isStaffOrAdmin, USER_ROLE_LABELS } from '@/lib/enums';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  section?: string;
  adminOnly?: boolean;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, openLogin, openProfile, logout } = useAuth();
  const { toast } = useToast();

  const isAdmin = isAdminRole(user?.vaiTro);

  const navItems: NavItem[] = useMemo(() => {
    const items: NavItem[] = [
      {
        href: '/admin/overview',
        label: 'Tổng quan',
        icon: <DashboardIcon />,
        section: 'NGHIỆP VỤ BÁN HÀNG',
      },
      {
        href: '/admin/pos',
        label: 'Lập đơn tại quầy (POS)',
        icon: <ReceiptIcon />,
      },
      {
        href: '/admin/orders',
        label: 'Quản lý đơn hàng',
        icon: <TruckIcon />,
      },
      {
        href: '/admin/products',
        label: 'Sản phẩm & Tồn kho',
        icon: <BoxIcon />,
      },
      {
        href: '/admin/promotions',
        label: 'Quản lý khuyến mãi',
        icon: <PercentIcon />,
      },
      {
        href: '/admin/customers',
        label: isAdmin ? 'Quản lý khách hàng' : 'Tra cứu khách hàng',
        icon: <UsersIcon />,
        section: isAdmin ? 'QUẢN TRỊ HỆ THỐNG' : 'TRA CỨU',
      },
    ];
    if (isAdmin) {
      items.push(
        {
          href: '/admin/catalog',
          label: 'Danh mục & Thuộc tính',
          icon: <TagIcon />,
          adminOnly: true,
        },
        {
          href: '/admin/staff',
          label: 'Nhân viên & Phân quyền',
          icon: <ShieldIcon />,
          adminOnly: true,
        },
        {
          href: '/admin/reports',
          label: 'Thống kê & Báo cáo',
          icon: <ChartIcon />,
          adminOnly: true,
        }
      );
    }
    return items;
  }, [isAdmin]);

  if (loading) {
    return (
      <div className="empty-state" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <div>
          <div className="spinner" />
          <p>Đang kiểm tra quyền truy cập...</p>
        </div>
      </div>
    );
  }

  if (!user || !isStaffOrAdmin(user.vaiTro)) {
    return (
      <div style={{ maxWidth: 520, margin: '80px auto', padding: '0 20px' }}>
        <div className="card empty-state">
          <div className="empty-state-icon">
            <ShieldIcon size={24} />
          </div>
          <h2 style={{ margin: '0 0 8px' }}>Khu vực Quản trị Hệ thống</h2>
          <p style={{ margin: '0 0 18px' }}>
            Chỉ tài khoản <strong>Nhân viên</strong> hoặc <strong>Quản lý (Admin)</strong> mới
            được truy cập trang quản trị.
          </p>
          <div className="flex gap-2" style={{ justifyContent: 'center' }}>
            {!user ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openLogin()}
              >
                Đăng nhập tài khoản Quản trị
              </button>
            ) : null}
            <Link href="/" className="btn btn-secondary">
              Quay lại Cửa hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isAdminOnlyRoute =
    pathname.startsWith('/admin/catalog') ||
    pathname.startsWith('/admin/staff') ||
    pathname.startsWith('/admin/reports');

  const currentNav =
    navItems.find((item) => pathname.startsWith(item.href)) || navItems[0];

  const handleLogout = () => {
    logout();
    toast('Đã đăng xuất khỏi hệ thống.', 'info');
    router.push('/');
  };

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <div className="dash-brand">
          <div className="dash-brand-icon">N11</div>
          <div>
            <div className="dash-brand-title">N11 FASHION</div>
            <div className="dash-brand-role">
              {USER_ROLE_LABELS[user.vaiTro] || user.vaiTro}
            </div>
          </div>
        </div>

        <nav className="dash-nav">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <React.Fragment key={item.href}>
                {item.section ? (
                  <div className="dash-nav-section">{item.section}</div>
                ) : null}
                <Link
                  href={item.href}
                  className={`dash-nav-btn${active ? ' active' : ''}`}
                >
                  {item.icon} {item.label}
                </Link>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="dash-sidebar-footer">
          <Link href="/" className="dash-nav-btn">
            <StoreIcon /> Xem cửa hàng
          </Link>
          <button
            type="button"
            className="dash-nav-btn"
            style={{ color: '#FCA5A5' }}
            onClick={handleLogout}
          >
            <LogoutIcon /> Đăng xuất
          </button>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <h1 className="dash-page-title">{currentNav.label}</h1>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={openProfile}
            >
              <UserIcon /> {user.hoTen}
            </button>
          </div>
        </header>

        <main className="dash-content">
          {isAdminOnlyRoute && !isAdmin ? (
            <div className="card empty-state">
              <h3>Không đủ quyền truy cập</h3>
              <p>Chức năng này chỉ dành cho vai trò Quản lý (Admin).</p>
              <Link href="/admin/overview" className="btn btn-primary btn-sm">
                Về Tổng quan
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
