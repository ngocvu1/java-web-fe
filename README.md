# N11 Fashion Studio — Front-end (Next.js App Router + TypeScript)

Giao diện Front-end cho **Hệ thống Quản lý Bán hàng Quần áo (Nhóm 11 - ĐH GTVT)** được dựng lại từ thiết kế gốc (`PTTK`) bằng **Next.js (App Router) + React + TypeScript**, tích hợp đầy đủ 8 nhóm REST API của Back-end **Spring Boot 3.4 + Oracle DB**.

## Kiến trúc kết nối API (Local / Docker / Vercel HTTPS → VPS)

Dự án tích hợp sẵn **Server-side API Proxy** tại `src/app/api/[...path]/route.ts` và `src/app/images/[...path]/route.ts`:

- Khi **`NEXT_PUBLIC_API_URL` để trống** *(khuyến nghị)*: trình duyệt chỉ gọi cùng domain `/api/*`, server Next.js sẽ tự động forward request (kèm header `Authorization: Bearer ...`) sang biến môi trường runtime **`API_PROXY_TARGET`**.
  - **Không dính lỗi CORS** khi chạy local.
  - **Không dính lỗi Mixed Content** khi Front-end chạy **HTTPS trên Vercel** còn Back-end VPS mới chỉ có **IP HTTP (`http://<VPS_IP>:8080`)**!
  - Đổi địa chỉ Back-end bất kỳ lúc nào mà **không cần build lại Docker image**.
- Khi cần gọi trực tiếp từ trình duyệt (Back-end VPS đã có domain HTTPS + cấu hình CORS), có thể đặt `NEXT_PUBLIC_API_URL=https://api.<ten-mien>`.

## 1. Chạy ở máy Local (Development)

```bash
# 1. Tạo file biến môi trường local
cp .env.example .env.local
# (Mặc định API_PROXY_TARGET=http://localhost:8080)

# 2. Cài đặt dependencies
npm install

# 3. Chạy dev server tại http://localhost:3000
npm run dev
```

## 2. Chạy bằng Docker Compose (kết nối cùng mạng BE local)

### Trường hợp A: Spring Boot đang chạy trên máy host (`localhost:8080`)
```bash
docker compose up -d --build
```
Truy cập `http://localhost:3000`. Container FE tự gọi sang `http://host.docker.internal:8080`.

### Trường hợp B: Spring Boot đang chạy trong 1 Docker network có sẵn
1. Kiểm tra tên Docker network của BE:
   ```bash
   docker network ls
   ```
2. Mở [docker-compose.yml](./docker-compose.yml), bỏ comment phần `backend_shared` và truyền biến:
   ```bash
   BE_DOCKER_NETWORK=<ten-network-be> API_PROXY_TARGET=http://<ten-service-be>:8080 docker compose up -d --build
   ```

## 3. Deploy lên Vercel (HTTPS cho cả nhóm truy cập)

1. Đẩy repo lên GitLab / GitHub và import vào **Vercel** (Framework Preset: **Next.js**).
2. Vào **Project Settings → Environment Variables**, thêm:
   - `API_PROXY_TARGET` = `http://<IP_VPS>:8080` *(hoặc `https://api.<ten-mien>`)*
   - *(Tùy chọn)* `NEXT_PUBLIC_API_URL` = để trống để đi qua proxy HTTPS của Vercel, tránh lỗi CORS & Mixed Content.
3. Nhấn **Deploy**.

## 4. Danh sách màn hình & phân quyền

| Đường dẫn | Đối tượng | Chức năng |
|---|---|---|
| `/` | Public / Khách hàng | Cửa hàng, banner khuyến mãi, tìm kiếm & lọc giá/màu/size, chi tiết sản phẩm, giỏ hàng |
| `/checkout` | Khách hàng (Auth) | Đặt hàng COD / QR chuyển khoản (VNPay), áp mã khuyến mãi |
| `/orders` | Khách hàng (Auth) | Theo dõi tiến trình đơn hàng, in hóa đơn, hủy đơn (`da_dat`) |
| `/admin/overview` | Nhân viên & Quản lý | Tổng quan doanh thu, đơn cần xử lý, cảnh báo tồn kho thấp |
| `/admin/pos` | Nhân viên & Quản lý | Lập đơn bán hàng tại quầy (POS) & tự động in hóa đơn |
| `/admin/orders` | Nhân viên & Quản lý | Quản lý đơn hàng & chuyển trạng thái theo quy trình |
| `/admin/products` | Nhân viên & Quản lý | Quản lý sản phẩm, biến thể, cập nhật nhanh tồn kho, ngừng/khôi phục bán |
| `/admin/promotions` | Nhân viên & Quản lý | Quản lý chương trình khuyến mãi |
| `/admin/customers` | Nhân viên & Quản lý | Tra cứu & quản lý tài khoản khách hàng |
| `/admin/catalog` | Chỉ Quản lý (`quan_ly`) | CRUD Danh mục, Màu sắc, Kích thước |
| `/admin/staff` | Chỉ Quản lý (`quan_ly`) | Quản lý nhân viên, phân quyền, khóa/mở khóa tài khoản |
| `/admin/reports` | Chỉ Quản lý (`quan_ly`) | Thống kê doanh thu/sản phẩm/khách hàng, biểu đồ Canvas, xuất Excel & PDF |

## 5. Tài khoản test mẫu (mật khẩu `123456`)

- **Quản lý (`quan_ly`):** `admin` / `123456`
- **Nhân viên (`nhan_vien`):** `nv_lan` / `123456`
- **Khách hàng (`khach_hang`):** `khach_minh` / `123456` hoặc `khach_huong` / `123456`
