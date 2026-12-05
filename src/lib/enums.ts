import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  RecordStatus,
  UserRole,
} from '@/types/api';

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  quan_ly: 'Quản lý (Admin)',
  nhan_vien: 'Nhân viên',
  khach_hang: 'Khách hàng',
};

export const RECORD_STATUS_LABELS: Record<RecordStatus, string> = {
  hoat_dong: 'Hoạt động',
  khong_hoat_dong: 'Không hoạt động',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  chua_thanh_toan: 'Chưa thanh toán',
  da_thanh_toan: 'Đã thanh toán',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  tien_mat: 'Tiền mặt (COD)',
  qr_chuyen_khoan: 'QR chuyển khoản',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  da_dat: 'Đã đặt',
  dang_chuan_bi: 'Đang chuẩn bị',
  dang_giao_hang: 'Đang giao hàng',
  giao_hang_thanh_cong: 'Giao hàng thành công',
  giao_hang_that_bai: 'Giao hàng thất bại',
};

export const ORDER_STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  da_dat: 'badge-info',
  dang_chuan_bi: 'badge-warning',
  dang_giao_hang: 'badge-purple',
  giao_hang_thanh_cong: 'badge-success',
  giao_hang_that_bai: 'badge-danger',
};

export const ORDER_STATUS_STEP_INDEX: Record<OrderStatus, number> = {
  da_dat: 0,
  dang_chuan_bi: 1,
  dang_giao_hang: 2,
  giao_hang_thanh_cong: 3,
  giao_hang_that_bai: 4,
};

export const DEFAULT_VALID_NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  da_dat: ['dang_chuan_bi', 'giao_hang_that_bai'],
  dang_chuan_bi: ['dang_giao_hang', 'giao_hang_that_bai'],
  dang_giao_hang: ['giao_hang_thanh_cong', 'giao_hang_that_bai'],
  giao_hang_thanh_cong: [],
  giao_hang_that_bai: ['dang_giao_hang'],
};

export function getNextStatusActionLabel(current: OrderStatus, next: OrderStatus): string {
  if (next === 'dang_chuan_bi') return 'Tiếp nhận & Chuẩn bị hàng';
  if (next === 'dang_giao_hang') {
    return current === 'giao_hang_that_bai' ? 'Giao lại đơn hàng' : 'Chuyển Đang giao hàng';
  }
  if (next === 'giao_hang_thanh_cong') return 'Xác nhận Giao thành công';
  return 'Đánh dấu Thất bại / Hủy đơn';
}

export function isStaffOrAdmin(role?: UserRole | null): boolean {
  return role === 'quan_ly' || role === 'nhan_vien';
}

export function isAdminRole(role?: UserRole | null): boolean {
  return role === 'quan_ly';
}
