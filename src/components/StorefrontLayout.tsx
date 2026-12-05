'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CartDrawer } from '@/components/CartDrawer';
import {
  CartIcon,
  DashboardIcon,
  LoginIcon,
  LogoutIcon,
  SearchIcon,
  TruckIcon,
  UserIcon,
} from '@/components/Icons';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { catalogApi } from '@/lib/api';
import { isStaffOrAdmin } from '@/lib/enums';
import type { CategoryDto } from '@/types/api';

interface StorefrontLayoutProps {
  children: React.ReactNode;
  keyword?: string;
  onKeywordChange?: (val: string) => void;
  selectedCategoryId?: number;
  onSelectCategory?: (id: number) => void;
}

export function StorefrontLayout({
  children,
  keyword = '',
  onKeywordChange,
  selectedCategoryId = 0,
  onSelectCategory,
}: StorefrontLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, openLogin, openRegister, openProfile, logout } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const { toast } = useToast();
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [localSearch, setLocalSearch] = useState(keyword);

  useEffect(() => {
    setLocalSearch(keyword);
  }, [keyword]);

  useEffect(() => {
    catalogApi
      .listCategories()
      .then((res) => {
        const active = (res.data || []).filter((c) => c.trangThai === 'hoat_dong');
        setCategories(active);
      })
      .catch(() => {
        setCategories([]);
      });
  }, []);

  const handleCategoryClick = (catId: number) => {
    if (onSelectCategory && pathname === '/') {
      onSelectCategory(catId);
    } else {
      router.push(catId ? `/?danhMucId=${catId}` : '/');
    }
  };

  const handleSearchInput = (value: string) => {
    setLocalSearch(value);
    if (onKeywordChange && pathname === '/') {
      onKeywordChange(value);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && pathname !== '/') {
      const q = localSearch.trim();
      router.push(q ? `/?keyword=${encodeURIComponent(q)}` : '/');
    }
  };

  const handleLogout = () => {
    logout();
    toast('Đã đăng xuất khỏi hệ thống.', 'info');
    if (pathname !== '/') router.push('/');
  };

  return (
    <div className="sf-shell">
      <header className="sf-header">
        <div className="sf-header-inner">
          <Link href="/" className="sf-brand" onClick={() => onSelectCategory?.(0)}>
            <div className="sf-brand-mark">N11</div>
            <div>
              N11 FASHION
              <span className="sf-brand-sub">Hệ thống Quản lý & Bán hàng • ĐH GTVT</span>
            </div>
          </Link>

          <div className="sf-search-box">
            <span className="sf-search-icon">
              <SearchIcon />
            </span>
            <input
              type="search"
              placeholder="Tìm sản phẩm theo tên, mã SP, SKU..."
              value={localSearch}
              onChange={(e) => handleSearchInput(e.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
          </div>

          <div className="sf-header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm sf-cart-btn"
              onClick={() => setDrawerOpen(true)}
            >
              <CartIcon /> Giỏ hàng
              <span className="sf-cart-badge">{cart.totalQuantity}</span>
            </button>

            {!user ? (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={openRegister}
                >
                  Đăng ký
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => openLogin()}
                >
                  <LoginIcon /> Đăng nhập
                </button>
              </>
            ) : (
              <>
                {isStaffOrAdmin(user.vaiTro) ? (
                  <Link href="/admin/overview" className="btn btn-dark btn-sm">
                    <DashboardIcon /> Quản trị
                  </Link>
                ) : null}
                <Link href="/orders" className="btn btn-secondary btn-sm">
                  <TruckIcon /> Đơn hàng
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={openProfile}
                >
                  <UserIcon /> {user.hoTen}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  title="Đăng xuất"
                  onClick={handleLogout}
                >
                  <LogoutIcon />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="sf-nav-strip">
          <div className="sf-nav-strip-inner">
            <button
              type="button"
              className={`sf-cat-pill${selectedCategoryId === 0 && pathname === '/' ? ' active' : ''}`}
              onClick={() => handleCategoryClick(0)}
            >
              Tất cả sản phẩm
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`sf-cat-pill${selectedCategoryId === c.id && pathname === '/' ? ' active' : ''}`}
                onClick={() => handleCategoryClick(c.id)}
              >
                {c.tenDanhMuc}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="sf-main">{children}</main>

      <footer className="sf-footer">
        <div className="sf-footer-inner">
          <div>
            <strong>N11 FASHION STUDIO</strong> — Website Quản lý Cửa hàng Quần áo (Nhóm 11 - ĐH
            GTVT)
          </div>
          <div>Hỗ trợ 3 vai trò: Khách hàng • Nhân viên • Quản lý (Admin)</div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
