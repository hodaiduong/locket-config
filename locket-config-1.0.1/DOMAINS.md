# Hostname và kết nối

Danh sách đầy đủ mọi đích mà gói 1.0.1 có thể chạm tới. Không có hostname nào
khác ngoài danh sách dưới đây do gói này tạo ra.

## 1. Do gói này trực tiếp tạo ra

| # | Hostname | Khi nào | Mục đích | Ghi chú |
|---|---|---|---|---|
| 1 | `raw.githubusercontent.com` | Khi app proxy tải `js/*.js` và khi bạn tải file `.conf` | Hosting tĩnh của GitHub Raw, khoá theo commit SHA | Đây là hosting duy nhất của gói. Không dùng GitHub Pages, không CNAME, không tên miền riêng |
| 2 | `firebaseremoteconfig.googleapis.com` | Chỉ khi MITM bật | Đọc response Remote Config để sửa cờ tính năng | Hạ tầng của Google, Locket dùng để lấy cấu hình. Gói này chỉ đọc response trên máy, không gọi vào project nào |
| 3 | `api.revenuecat.com` | Chỉ khi MITM bật | Đọc response subscriber để sửa hạn entitlement `Gold` | Hạ tầng RevenueCat, Locket dùng để kiểm tra gói mua |

Không có hostname nào khác được gói này thêm vào. Không có `dns-server` tuỳ chỉnh:
DNS là của hệ thống trên máy bạn.

## 2. Do ứng dụng Locket tự kết nối (ngoài phạm vi gói)

Gói này không chặn, không chuyển hướng, không giải mã các kết nối sau. Chúng tồn
tại vì Locket cần chúng để chạy bình thường, và gói này không đụng tới:

| Hostname | Vai trò |
|---|---|
| `api.locketcamera.com` | API chính của Locket (đăng nhập, bạn bè, gửi ảnh) |
| `cdn.locketcamera.com` | CDN ảnh |
| `firebasestorage.googleapis.com` | Storage của Firebase (ảnh, video) |
| `firestore.googleapis.com` | Firestore (dữ liệu bạn bè, moment) |
| `identitytoolkit.googleapis.com` | Firebase Auth (đăng nhập) |
| `securetoken.googleapis.com` | Firebase Auth (làm mới token) |
| `*.googleapis.com` (dịch vụ Firebase khác) | Remote Config, Messaging, v.v. |

Danh sách mục 2 là hostname phổ biến của Locket/Firebase và có thể đổi khi app cập
nhật. Gói này không kiểm soát, không sửa và không chuyển hướng chúng.

## 3. Những gì KHÔNG có trong gói

- Không có `CNAME`, không có GitHub Pages, không có tên miền riêng.
- Không có server của người xuất gói, không có `zaka.live`, không có endpoint của
  bên thứ ba nào khác.
- Không có endpoint phân tích, telemetry, crash report, quảng cáo.
- Không có `update-url`, không có cơ chế tự cập nhật, không tải mã động.
- Không có DNS tuỳ chỉnh, không có CDN rewrite, không có storage bucket.
- Không có chứng chỉ, private key, token hay thông tin đăng nhập.

## 4. Cách tự kiểm tra

```
sh tools/verify.sh
```

Hoặc chỉ xem URL:

```
grep -RInE "https?://" configs/*.conf js/*.js
```

Kết quả chỉ được chứa `raw.githubusercontent.com` (script-path trong `.conf`) và
hai hostname `firebaseremoteconfig.googleapis.com`, `api.revenuecat.com` (pattern
và `hostname` trong mục `[MITM]`).
