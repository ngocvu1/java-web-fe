// ============================================================================
// Spring Boot Back-end API TypeScript Types (v1.0.0)
// ============================================================================

export type UserRole = 'quan_ly' | 'nhan_vien' | 'khach_hang';
export type RecordStatus = 'hoat_dong' | 'khong_hoat_dong';
export type PaymentStatus = 'chua_thanh_toan' | 'da_thanh_toan';
export type PaymentMethod = 'tien_mat' | 'qr_chuyen_khoan';
export type OrderStatus =
  | 'da_dat'
  | 'dang_chuan_bi'
  | 'dang_giao_hang'
  | 'giao_hang_thanh_cong'
  | 'giao_hang_that_bai';

export interface ApiResponse<T = unknown> {
  ok: boolean;
  message: string;
  data: T;
  errors?: Record<string, string>;
  timestamp?: string;
}

export interface ApiErrorShape {
  ok: false;
  message: string;
  errors?: Record<string, string>;
  status?: number;
}

// ---- Auth & Users ----

export interface UserDto {
  id: number;
  tenDangNhap: string;
  hoTen: string;
  email: string;
  soDienThoai: string;
  diaChi?: string | null;
  ngaySinh?: string | null;
  anhDaiDien?: string | null;
  vaiTro: UserRole;
  trangThai: RecordStatus;
  maNhanVien?: string | null;
  boPhan?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginRequest {
  identifier: string;
  matKhau: string;
}

export interface LoginResponseData {
  accessToken: string;
  tokenType: string;
  redirectView: 'dashboard' | 'storefront';
  user: UserDto;
}

export interface RegisterRequest {
  tenDangNhap: string;
  hoTen: string;
  email: string;
  soDienThoai: string;
  diaChi?: string;
  ngaySinh?: string;
  matKhau: string;
  xacNhanMatKhau: string;
}

export interface UpdateProfileRequest {
  hoTen: string;
  email: string;
  soDienThoai: string;
  diaChi?: string;
  ngaySinh?: string;
  anhDaiDien?: string;
}

export interface ChangePasswordRequest {
  matKhauCu: string;
  matKhauMoi: string;
}

export interface AdminUserPayload {
  tenDangNhap?: string;
  hoTen: string;
  email: string;
  soDienThoai: string;
  diaChi?: string;
  ngaySinh?: string;
  vaiTro: UserRole;
  trangThai?: RecordStatus;
  matKhau?: string;
  maNhanVien?: string;
  boPhan?: string;
}

// ---- Categories, Colors, Sizes ----

export interface CategoryDto {
  id: number;
  tenDanhMuc: string;
  moTa?: string | null;
  trangThai: RecordStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface ColorDto {
  id: number;
  tenMau: string;
  maMau: string;
  trangThai: RecordStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface SizeDto {
  id: number;
  tenKichThuoc: string;
  thuTuHienThi: number;
  trangThai: RecordStatus;
  createdAt?: string;
  updatedAt?: string;
}

// ---- Products & Variants ----

export interface ProductImageDto {
  id: number;
  duongDanHinhAnh: string;
  createdAt?: string;
}

export interface ProductVariantDto {
  id: number;
  sanPhamId: number;
  mauSacId: number;
  tenMau: string;
  maMau: string;
  kichThuocId: number;
  tenKichThuoc: string;
  thuTuHienThi: number;
  maSku: string;
  giaBan: number;
  giaKhuyenMai?: number | null;
  giaHienTai: number;
  soLuongTon: number;
  trangThai: RecordStatus;
}

export interface ProductDetailDto {
  id: number;
  maSanPham: string;
  tenSanPham: string;
  moTa?: string | null;
  danhMucId: number;
  tenDanhMuc?: string | null;
  luotXem: number;
  trangThai: RecordStatus;
  ngayNhap?: string | null;
  mainImage?: string | null;
  images: ProductImageDto[];
  variants: ProductVariantDto[];
  minPrice: number;
  maxPrice: number;
  minBasePrice: number;
  totalStock: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductQueryParams {
  keyword?: string;
  danhMucId?: number;
  mauSacId?: number;
  kichThuocId?: number;
  minPrice?: number;
  maxPrice?: number;
  includeInactive?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular';
}

export interface ProductVariantInput {
  id?: number | null;
  mauSacId: number;
  kichThuocId: number;
  maSku: string;
  giaBan: number;
  giaKhuyenMai?: number | null;
  soLuongTon: number;
  trangThai: RecordStatus;
}

export interface ProductSaveRequest {
  maSanPham: string;
  tenSanPham: string;
  moTa?: string;
  danhMucId: number;
  trangThai: RecordStatus;
  ngayNhap?: string;
  images: string[];
  variants: ProductVariantInput[];
}

// ---- Cart ----

export interface CartItemDto {
  id: number;
  bienTheSanPhamId: number;
  sanPhamId: number;
  maSanPham: string;
  tenSanPham: string;
  maSku: string;
  tenMau: string;
  maMau: string;
  tenKichThuoc: string;
  hinhAnh?: string | null;
  donGia: number;
  soLuong: number;
  soLuongTon: number;
  thanhTien: number;
}

export interface CartResponse {
  gioHangId: number;
  totalQuantity: number;
  subtotal: number;
  items: CartItemDto[];
}

// ---- Promotions ----

export interface PromotionDto {
  id: number;
  tenKhuyenMai: string;
  maKhuyenMai: string;
  phanTramKhuyenMai: number;
  ngayBatDau: string;
  ngayKetThuc: string;
  moTa?: string | null;
  trangThai: RecordStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApplyPromotionResponse {
  khuyenMaiId: number;
  maKhuyenMai: string;
  tenKhuyenMai: string;
  phanTramKhuyenMai: number;
  giamGia: number;
  tongSauGiam: number;
}

export interface PromotionSaveRequest {
  tenKhuyenMai: string;
  maKhuyenMai: string;
  phanTramKhuyenMai: number;
  ngayBatDau: string;
  ngayKetThuc: string;
  moTa?: string;
  trangThai: RecordStatus;
}

// ---- Orders ----

export interface OrderItemDto {
  id?: number;
  bienTheSanPhamId: number;
  sanPhamId?: number;
  maSanPham?: string;
  tenSanPham: string;
  maSku?: string;
  tenMau?: string;
  maMau?: string;
  tenKichThuoc?: string;
  hinhAnh?: string | null;
  donGia: number;
  soLuong: number;
  thanhTien: number;
}

export interface OrderDetailDto {
  id: number;
  maDonHang: string;
  khachHangId?: number | null;
  tenKhachHang?: string | null;
  nhanVienId?: number | null;
  tenNhanVien?: string | null;
  tenNguoiNhan: string;
  soDienThoaiNguoiNhan: string;
  diaChiGiaoHang: string;
  ghiChu?: string | null;
  phuongThucThanhToan: PaymentMethod;
  trangThaiThanhToan: PaymentStatus;
  trangThaiMua: OrderStatus;
  maKhuyenMai?: string | null;
  tamTinh: number;
  tienGiam: number;
  tongTien: number;
  maGiaoDich?: string | null;
  isPos?: boolean;
  loaiDon?: string;
  thoiGianDatHang?: string;
  createdAt?: string;
  updatedAt?: string;
  validNextStatuses?: OrderStatus[];
  items: OrderItemDto[];
}

export interface CreateOrderRequest {
  tenNguoiNhan: string;
  soDienThoaiNguoiNhan: string;
  diaChiGiaoHang: string;
  ghiChu?: string;
  phuongThucThanhToan: PaymentMethod;
  maKhuyenMai?: string;
  isPos?: boolean;
  khachHangId?: number;
  items?: Array<{ bienTheSanPhamId: number; soLuong: number }>;
}

export interface ConfirmPaymentRequest {
  success: boolean;
  maGiaoDich?: string;
}

// ---- Statistics ----

export interface LowStockVariantDto {
  variantId: number;
  sanPhamId: number;
  maSanPham: string;
  tenSanPham: string;
  maSku: string;
  tenMau: string;
  tenKichThuoc: string;
  soLuongTon: number;
}

export interface DailySeriesItem {
  date: string;
  orders: number;
  revenue: number;
  failedOrders: number;
}

export interface PaymentCountItem {
  count: number;
  revenue: number;
}

export interface TopProductItem {
  sanPhamId: number;
  maSanPham: string;
  tenSanPham: string;
  danhMuc: string;
  qtySold: number;
  revenue: number;
}

export interface CategoryStatItem {
  name: string;
  qty: number;
  revenue: number;
}

export interface TopCustomerItem {
  id: number;
  hoTen: string;
  soDienThoai: string;
  orders: number;
  totalSpend: number;
}

export interface ThongKeResponse {
  empty: boolean;
  tongQuan: {
    totalRevenue: number;
    totalDiscount: number;
    totalOrders: number;
    successfulOrders: number;
    pendingOrders: number;
    failedOrders: number;
    statusCounts: Record<OrderStatus, number>;
    activeCustomers: number;
    totalStock: number;
    lowStockVariants: LowStockVariantDto[];
  } | null;
  doanhThu: {
    dailySeries: DailySeriesItem[];
    paymentCounts: Record<PaymentMethod, PaymentCountItem>;
  } | null;
  sanPham: {
    topProducts: TopProductItem[];
    categoryStats: CategoryStatItem[];
  } | null;
  khachHang: {
    topCustomers: TopCustomerItem[];
  } | null;
}
