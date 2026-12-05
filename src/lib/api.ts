import axios, { AxiosError } from 'axios';
import type {
  AdminUserPayload,
  ApiErrorShape,
  ApiResponse,
  ApplyPromotionResponse,
  CartResponse,
  CategoryDto,
  ChangePasswordRequest,
  ColorDto,
  ConfirmPaymentRequest,
  CreateOrderRequest,
  LoginRequest,
  LoginResponseData,
  OrderDetailDto,
  OrderStatus,
  PaymentStatus,
  ProductDetailDto,
  ProductQueryParams,
  ProductSaveRequest,
  PromotionDto,
  PromotionSaveRequest,
  RecordStatus,
  RegisterRequest,
  SizeDto,
  ThongKeResponse,
  UpdateProfileRequest,
  UserDto,
  UserRole,
} from '@/types/api';

const TOKEN_STORAGE_KEY = 'accessToken';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

/**
 * If NEXT_PUBLIC_API_URL is set (e.g. https://api.domain.com), call directly.
 * Otherwise use empty string so browser calls same-origin `/api/*`
 * which Next.js server-side proxy forwards to `API_PROXY_TARGET`.
 */
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse<unknown>>) => {
    const status = error.response?.status;
    if (status === 401 && typeof window !== 'undefined') {
      const hadToken = Boolean(getStoredToken());
      if (hadToken) {
        setStoredToken(null);
        window.dispatchEvent(new CustomEvent('n11:unauthorized'));
      }
    }

    const payload = error.response?.data;
    const normalized: ApiErrorShape = {
      ok: false,
      message:
        payload?.message ||
        (error.code === 'ECONNABORTED'
          ? 'Hết thời gian kết nối máy chủ.'
          : status === 502 || status === 503 || status === 504
            ? 'Không thể kết nối tới máy chủ Back-end Spring Boot.'
            : 'Lỗi kết nối máy chủ. Vui lòng thử lại.'),
      errors: payload?.errors,
      status,
    };
    return Promise.reject(normalized);
  }
);

async function unwrap<T>(promise: Promise<{ data: ApiResponse<T> }>): Promise<ApiResponse<T>> {
  const res = await promise;
  return res.data;
}

export function getErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi.'): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message?: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return fallback;
}

export function getFieldErrors(err: unknown): Record<string, string> {
  if (err && typeof err === 'object' && 'errors' in err && (err as { errors?: unknown }).errors) {
    return (err as { errors: Record<string, string> }).errors;
  }
  return {};
}

// ============================================================================
// Group 1: Auth & Profile (/api/auth)
// ============================================================================
export const authApi = {
  login: (body: LoginRequest) =>
    unwrap<LoginResponseData>(apiClient.post('/api/auth/login', body)),
  register: (body: RegisterRequest) =>
    unwrap<UserDto>(apiClient.post('/api/auth/register', body)),
  me: () => unwrap<UserDto>(apiClient.get('/api/auth/me')),
  updateProfile: (body: UpdateProfileRequest) =>
    unwrap<UserDto>(apiClient.put('/api/auth/me', body)),
  changePassword: (body: ChangePasswordRequest) =>
    unwrap<null>(apiClient.put('/api/auth/change-password', body)),
};

// ============================================================================
// Group 2: Categories, Colors, Sizes
// ============================================================================
export const catalogApi = {
  listCategories: () => unwrap<CategoryDto[]>(apiClient.get('/api/categories')),
  createCategory: (body: { tenDanhMuc: string; moTa?: string; trangThai: RecordStatus }) =>
    unwrap<CategoryDto>(apiClient.post('/api/categories', body)),
  updateCategory: (id: number, body: { tenDanhMuc: string; moTa?: string; trangThai: RecordStatus }) =>
    unwrap<CategoryDto>(apiClient.put(`/api/categories/${id}`, body)),
  deleteCategory: (id: number) =>
    unwrap<null>(apiClient.delete(`/api/categories/${id}`)),

  listColors: () => unwrap<ColorDto[]>(apiClient.get('/api/colors')),
  createColor: (body: { tenMau: string; maMau: string; trangThai: RecordStatus }) =>
    unwrap<ColorDto>(apiClient.post('/api/colors', body)),
  updateColor: (id: number, body: { tenMau: string; maMau: string; trangThai: RecordStatus }) =>
    unwrap<ColorDto>(apiClient.put(`/api/colors/${id}`, body)),
  deleteColor: (id: number) =>
    unwrap<null>(apiClient.delete(`/api/colors/${id}`)),

  listSizes: () => unwrap<SizeDto[]>(apiClient.get('/api/sizes')),
  createSize: (body: { tenKichThuoc: string; thuTuHienThi: number; trangThai: RecordStatus }) =>
    unwrap<SizeDto>(apiClient.post('/api/sizes', body)),
  updateSize: (id: number, body: { tenKichThuoc: string; thuTuHienThi: number; trangThai: RecordStatus }) =>
    unwrap<SizeDto>(apiClient.put(`/api/sizes/${id}`, body)),
  deleteSize: (id: number) =>
    unwrap<null>(apiClient.delete(`/api/sizes/${id}`)),
};

// ============================================================================
// Group 3: Products & Stock (/api/products)
// ============================================================================
export const productsApi = {
  list: (params?: ProductQueryParams) => {
    const cleanParams: Record<string, string | number | boolean> = {};
    if (params) {
      if (params.keyword?.trim()) cleanParams.keyword = params.keyword.trim();
      if (params.danhMucId) cleanParams.danhMucId = params.danhMucId;
      if (params.mauSacId) cleanParams.mauSacId = params.mauSacId;
      if (params.kichThuocId) cleanParams.kichThuocId = params.kichThuocId;
      if (params.minPrice) cleanParams.minPrice = params.minPrice;
      if (params.maxPrice) cleanParams.maxPrice = params.maxPrice;
      if (params.includeInactive) cleanParams.includeInactive = true;
      if (params.sort) cleanParams.sort = params.sort;
    }
    return unwrap<ProductDetailDto[]>(apiClient.get('/api/products', { params: cleanParams }));
  },
  getById: (id: number, incrementView = true) =>
    unwrap<ProductDetailDto>(apiClient.get(`/api/products/${id}`, { params: { incrementView } })),
  create: (body: ProductSaveRequest) =>
    unwrap<ProductDetailDto>(apiClient.post('/api/products', body)),
  update: (id: number, body: ProductSaveRequest) =>
    unwrap<ProductDetailDto>(apiClient.put(`/api/products/${id}`, body)),
  updateVariantStock: (variantId: number, soLuongTon: number) =>
    unwrap<unknown>(apiClient.patch(`/api/products/variants/${variantId}/stock`, { soLuongTon })),
  softDelete: (id: number) =>
    unwrap<null>(apiClient.delete(`/api/products/${id}`)),
  restore: (id: number) =>
    unwrap<ProductDetailDto>(apiClient.patch(`/api/products/${id}/restore`)),
};

// ============================================================================
// Group 4: Cart (/api/cart)
// ============================================================================
export const cartApi = {
  get: () => unwrap<CartResponse>(apiClient.get('/api/cart')),
  addItem: (bienTheSanPhamId: number, soLuong: number) =>
    unwrap<CartResponse>(apiClient.post('/api/cart/items', { bienTheSanPhamId, soLuong })),
  updateItem: (itemId: number, soLuong: number) =>
    unwrap<CartResponse>(apiClient.put(`/api/cart/items/${itemId}`, { soLuong })),
  removeItem: (itemId: number) =>
    unwrap<CartResponse>(apiClient.delete(`/api/cart/items/${itemId}`)),
  clear: () => unwrap<null>(apiClient.delete('/api/cart')),
};

// ============================================================================
// Group 5: Promotions (/api/promotions)
// ============================================================================
export const promotionsApi = {
  listActive: () => unwrap<PromotionDto[]>(apiClient.get('/api/promotions/active')),
  apply: (maKhuyenMai: string, tamTinh: number) =>
    unwrap<ApplyPromotionResponse>(apiClient.post('/api/promotions/apply', { maKhuyenMai, tamTinh })),
  listAll: (params?: { keyword?: string; onlyActive?: boolean }) => {
    const clean: Record<string, string | boolean> = {};
    if (params?.keyword?.trim()) clean.keyword = params.keyword.trim();
    if (params?.onlyActive) clean.onlyActive = true;
    return unwrap<PromotionDto[]>(apiClient.get('/api/promotions', { params: clean }));
  },
  create: (body: PromotionSaveRequest) =>
    unwrap<PromotionDto>(apiClient.post('/api/promotions', body)),
  update: (id: number, body: PromotionSaveRequest) =>
    unwrap<PromotionDto>(apiClient.put(`/api/promotions/${id}`, body)),
  toggle: (id: number) =>
    unwrap<PromotionDto>(apiClient.patch(`/api/promotions/${id}/toggle`)),
  remove: (id: number) =>
    unwrap<null>(apiClient.delete(`/api/promotions/${id}`)),
};

// ============================================================================
// Group 6: Orders (/api/orders)
// ============================================================================
export const ordersApi = {
  list: (params?: {
    keyword?: string;
    trangThaiMua?: OrderStatus | '';
    trangThaiThanhToan?: PaymentStatus | '';
  }) => {
    const clean: Record<string, string> = {};
    if (params?.keyword?.trim()) clean.keyword = params.keyword.trim();
    if (params?.trangThaiMua) clean.trangThaiMua = params.trangThaiMua;
    if (params?.trangThaiThanhToan) clean.trangThaiThanhToan = params.trangThaiThanhToan;
    return unwrap<OrderDetailDto[]>(apiClient.get('/api/orders', { params: clean }));
  },
  getById: (id: number) => unwrap<OrderDetailDto>(apiClient.get(`/api/orders/${id}`)),
  create: (body: CreateOrderRequest) =>
    unwrap<OrderDetailDto>(apiClient.post('/api/orders', body)),
  confirmPayment: (id: number, body: ConfirmPaymentRequest) =>
    unwrap<OrderDetailDto>(apiClient.post(`/api/orders/${id}/confirm-payment`, body)),
  updateStatus: (id: number, trangThaiMua: OrderStatus) =>
    unwrap<OrderDetailDto>(apiClient.patch(`/api/orders/${id}/status`, { trangThaiMua })),
  cancel: (id: number) =>
    unwrap<OrderDetailDto>(apiClient.post(`/api/orders/${id}/cancel`)),
};

// ============================================================================
// Group 7: Users & Roles (/api/users)
// ============================================================================
export const usersApi = {
  listCustomers: (params?: { keyword?: string; trangThai?: RecordStatus | '' }) => {
    const clean: Record<string, string> = {};
    if (params?.keyword?.trim()) clean.keyword = params.keyword.trim();
    if (params?.trangThai) clean.trangThai = params.trangThai;
    return unwrap<UserDto[]>(apiClient.get('/api/users/customers', { params: clean }));
  },
  listStaff: (params?: { keyword?: string; vaiTro?: UserRole | ''; trangThai?: RecordStatus | '' }) => {
    const clean: Record<string, string> = {};
    if (params?.keyword?.trim()) clean.keyword = params.keyword.trim();
    if (params?.vaiTro) clean.vaiTro = params.vaiTro;
    if (params?.trangThai) clean.trangThai = params.trangThai;
    return unwrap<UserDto[]>(apiClient.get('/api/users/staff', { params: clean }));
  },
  create: (body: AdminUserPayload) => unwrap<UserDto>(apiClient.post('/api/users', body)),
  update: (id: number, body: AdminUserPayload) => unwrap<UserDto>(apiClient.put(`/api/users/${id}`, body)),
  updateRole: (id: number, vaiTro: UserRole) =>
    unwrap<UserDto>(apiClient.patch(`/api/users/${id}/role`, { vaiTro })),
  toggleLock: (id: number) => unwrap<UserDto>(apiClient.patch(`/api/users/${id}/toggle-lock`)),
  remove: (id: number) => unwrap<null>(apiClient.delete(`/api/users/${id}`)),
};

// ============================================================================
// Group 8: Statistics (/api/statistics)
// ============================================================================
export const statisticsApi = {
  get: (params?: { tuNgay?: string; denNgay?: string }) => {
    const clean: Record<string, string> = {};
    if (params?.tuNgay) clean.tuNgay = params.tuNgay;
    if (params?.denNgay) clean.denNgay = params.denNgay;
    return unwrap<ThongKeResponse>(apiClient.get('/api/statistics', { params: clean }));
  },
};
