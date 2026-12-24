# Locket config 1.0.3

Gói cấu hình tĩnh cho app proxy trên iPhone, dùng với Locket. Toàn bộ gói là file
text đọc được; không có bước build, không dependency, không script tự cập nhật,
không cần GitHub Token, mật khẩu hay quyền quản trị tài khoản của bạn.

- Phiên bản: **1.0.3**
- Ngày xuất: 2026-12-24
- Thay đổi 1.0.3: xem `README-FIX.md` và `CHANGELOG.md`
- Hosting: **GitHub Raw**, repository `hodaiduong/locket-config`, khoá theo **commit SHA**
- Không dùng GitHub Pages, không `CNAME`, không tên miền riêng
- Script: JavaScript ES5, chạy trong app proxy trên máy
- Không có Root CA, không có private key, không có token trong gói

---

## 1. Trong gói có gì

```
locket-config-1.0.1/
├── README.md                    File này
├── CHANGELOG.md                 1.0.0 -> 1.0.1, từng thay đổi
├── DOMAINS.md                   Danh sách đầy đủ hostname có thể được kết nối
├── VERSION
├── SHA256SUMS.txt               Mã kiểm tra toàn vẹn
├── configs/
│   ├── locket.conf              MITM TẮT (mặc định, trạng thái an toàn)
│   └── locket-mitm-on.conf      MITM BẬT (chỉ khi bạn chủ động chọn)
├── js/
│   ├── locket-remoteconfig.js   Sửa response Remote Config của Locket
│   └── locket-revenuecat.js     Sửa hạn entitlement Gold trong response RevenueCat
└── tools/
    ├── pin-version.sh           Ghi commit SHA vào 2 file .conf
    └── verify.sh                Tự kiểm tra gói
```

Không có `index.html`, không có `.nojekyll`, không có `CNAME`: gói này không cần
GitHub Pages.

---

## 2. Mã nguồn này thực sự làm gì

Hai file JS chạy **bên trong app proxy trên máy bạn**, chỉ trên response của đúng
hai hostname, và chỉ sửa nội dung JSON mà app sẽ đọc.

### `js/locket-remoteconfig.js`

- Chỉ chạy khi: response có status **200**, host là
  `firebaseremoteconfig.googleapis.com`, `User-Agent` của request chứa `Locket`.
- Nếu body không phải JSON hợp lệ, hoặc không có object `entries`, thì trả body
  **nguyên vẹn** và không làm gì thêm.
- Trong `entries`, chỉ sửa đúng **4 khoá**:

  | Khoá | Giá trị ghi vào | Ghi chú |
  |---|---|---|
  | `feature_gates` | 15 khoá Gold đặt thành `"enabled"` | Các khoá khác trong chuỗi JSON này giữ nguyên |
  | `camera` | `gold_max_duration` = 60, `max_duration` = 60 | Chỉ 2 khoá con này; `ultra_wide`, `quality_mbps`, `telephoto`... giữ nguyên |
  | `camera_roll` | `gold_max_duration`, `video_max_duration`, `max_duration`, `trim_max_duration`, `camera_roll_max_duration` = 30 | Chỉ 5 khoá con này |
  | `longer_camera_roll_videos_enabled` | `"true"` | |

  15 khoá Gold: `app_icon_picker`, `camera_roll`, `camera_theme`, `locket_views`,
  `long_captions`, `longer_video`, `unlimited_friends`, `priority_support`,
  `profile_badge`, `remove_ads`, `video`, `custom_widget_frames`,
  `camera_filter_sheet`, `streak_recovery`, `streak_reminders`.
- Trả lại đúng JSON đó, chỉ các giá trị trên là khác.

### `js/locket-revenuecat.js`

- Chỉ chạy khi: response status **200**, host là `api.revenuecat.com`, đường dẫn
  `/v1/receipts` hoặc `/v1/subscribers/<id>`, `User-Agent` chứa `Locket`.
- Nếu JSON không hợp lệ hoặc không có object `subscriber`, trả body nguyên vẹn.
- Trong `subscriber.entitlements`, chỉ đụng tới entitlement `Gold`:
  - `expires_date` → `2099-01-09T01:04:17Z`
  - `grace_period_expires_date` → `null`
  - Các trường khác của `Gold` (`purchase_date`, `product_identifier`...) giữ nguyên.
  - Nếu `Gold` chưa tồn tại, tạo mới với 4 trường: `expires_date`,
    `purchase_date` = `2024-01-01T00:00:00Z`, `product_identifier` =
    `com.locket.gold.yearly`, `grace_period_expires_date` = `null`.
- Không thêm `subscriptions`, không thêm receipt, không sửa `non_subscriptions`,
  `original_app_user_id`, `attributes` hay entitlement khác.

### `[Header Rewrite]` trong file `.conf`

- Xoá header `x-revenuecat-etag` trên **request** tới `api.revenuecat.com`, để
  server trả body đầy đủ thay vì `304 Not Modified`.
- Đây là sửa trên máy: **không thêm** header nào, không gửi gì đi đâu.

### Nguồn script

- `script-path` trỏ tới `raw.githubusercontent.com/hodaiduong/locket-config/<commit
  SHA>/js/...`. Không có host nào khác.

---

## 3. Những gì mã nguồn KHÔNG làm

- Không gọi mạng: không `fetch`, không `XMLHttpRequest`, không `$httpClient`,
  không `WebSocket`, không beacon.
- Không `eval`, không `new Function`, không `import()`, không tải mã động, không
  cơ chế tự cập nhật.
- Không làm rối, không mã hoá logic, không `atob`/`btoa` để giấu nội dung.
- Không `console.log`, không ghi file, không lưu trữ gì.
- Không đọc hay chuyển tiếp token, cookie, `Authorization`, IDFA, thông tin thiết bị.
  Chỉ đọc 2 header, tại chỗ: `User-Agent` và `Host`.
- Không đụng app khác: nếu `User-Agent` không chứa `Locket`, response trả lại nguyên byte.
- Không thay đổi và không vô hiệu hoá cơ chế bảo mật nào của app.
- Không sửa: danh bạ, số điện thoại, quyền theo dõi/ATT, thông báo, menu debug,
  CDN, storage bucket, cache, `sentry*`, `keychain*`, các thiết lập quyền riêng tư.
  (So với 1.0.0, toàn bộ các khoá đó đã bị xoá khỏi script - xem `CHANGELOG.md`.)
- Không xử lý response lỗi: mọi status khác `200` (3xx, 4xx, 5xx) đi thẳng về app.
- Không xử lý response sai cấu trúc: JSON lỗi, thiếu object gốc, sai kiểu dữ liệu →
  trả nguyên body.
- Không dùng server của Zaka, không dùng tài nguyên bên thứ ba nào khác ngoài
  `raw.githubusercontent.com` (hosting) và chính hai API mà Locket vốn đã gọi.

---

## 4. Dữ liệu được xử lý

| Dữ liệu | Ở đâu | Mục đích | Có gửi đi không | Có ghi lại không |
|---|---|---|---|---|
| `User-Agent` của request | bộ nhớ app proxy | nhận ra request của Locket, bỏ qua app khác | Không | Không |
| `Host` của request | bộ nhớ app proxy | xác nhận đúng hostname đích | Không | Không |
| Response body Remote Config | bộ nhớ app proxy | sửa 4 khoá ở mục 2 | Không | Không |
| Response body RevenueCat | bộ nhớ app proxy | sửa hạn entitlement `Gold` | Không | Không |

Không có dữ liệu nào được ghi ra file, ghi log, lưu cache hay gửi tới bên thứ ba.

---

## 5. Giới hạn đã đặt trong mã

| Giới hạn | Giá trị | Xử lý khi vượt |
|---|---|---|
| Kích thước body | 262144 ký tự | trả nguyên body, không sửa |
| Thời gian chạy | 800 ms | trả nguyên body, không sửa |
| Status | chỉ `200` | trả nguyên body |
| Host | đúng 1 hostname mỗi script | trả nguyên body |
| Ứng dụng | `User-Agent` phải chứa `Locket` | trả nguyên body |
| Response lỗi / JSON lỗi | - | trả nguyên body |

Trong `.conf`, `max-size=262144` và `timeout=10` đặt cùng ngưỡng để app proxy
không đưa body lớn hơn vào script.

---

## 6. Cài đặt

### Bước 1 - đưa mã nguồn lên GitHub (bạn tự làm)

1. Tạo repository **public** tên `locket-config` dưới tài khoản `hodaiduong`
   (hoặc đổi owner trong `.conf` nếu bạn dùng tài khoản khác).
2. Giải nén gói này, đặt toàn bộ nội dung vào nhánh `main`, commit, push.
3. Không cần bật Pages, không cần thêm DNS, không cần tên miền.

### Bước 2 - lấy commit SHA và khoá phiên bản

```sh
git rev-parse HEAD          # 40 ký tự hex
sh tools/pin-version.sh <commit-sha>
```

Lệnh này tạo:

```
configs/pinned/locket.conf
configs/pinned/locket-mitm-on.conf
```

Hai file này giống bản gốc, chỉ thay `__COMMIT_SHA__` bằng SHA bạn đưa.
`SHA256SUMS.txt` không liệt kê thư mục `configs/pinned/` vì đây là file dẫn xuất;
muốn kiểm tra thì so với bản gốc trong `configs/`.

Vì sao dùng SHA: nội dung script được ghim vào một commit cụ thể, `main` đổi cũng
không ảnh hưởng máy bạn. Không có cơ chế tự cập nhật. Muốn lên bản mới, bạn tự
chạy lại `pin-version.sh` với SHA mới.

### Bước 3 - import vào app proxy

Cách A, dán URL raw của file `.conf` đã pin:

```
https://raw.githubusercontent.com/hodaiduong/locket-config/<commit-sha>/configs/pinned/locket.conf
```

- **Shadowrocket**: dấu **+** → Type **Config** → dán URL → Save → chọn config → **Use**.
- **Loon / Quantumult X / Surge**: import URL tương ứng, hoặc tải file rồi import từ file.

Cách B, tải file `configs/pinned/locket.conf` về máy rồi import từ file. Cách này
không cần mạng lúc import.

Sau khi import, tắt hẳn Locket (vuốt khỏi đa nhiệm) rồi mở lại.

### Bước 4 - trạng thái mặc định

`configs/locket.conf` có `enable = false` trong mục `[MITM]`:

- Không traffic HTTPS nào bị giải mã.
- Hai script không chạy, vì app proxy chỉ chạy script cho request đã giải mã.
- Toàn bộ lưu lượng đi thẳng (`FINAL,DIRECT`).

Muốn script hoạt động thì đây là quyết định của bạn: đổi `enable = false` thành
`true` trong file đã pin, hoặc dùng `configs/pinned/locket-mitm-on.conf`.

### Bước 5 - CA (không có trong gói)

Gói này **không kèm** CA, không kèm private key. CA do app proxy trên máy sinh ra
và không rời khỏi máy:

- Shadowrocket: **Settings → Certificate → Generate CA Certificate** → cài profile
  → **Cài đặt → Cài đặt chung → Giới thiệu → Cài đặt chứng chỉ tin cậy** → bật Full Trust.
- Loon / Quantumult X / Surge: mục cài đặt chứng chỉ tương ứng, rồi cũng bật
  Full Trust trong cài đặt hệ thống.

---

## 7. Kiểm tra toàn vẹn

```sh
shasum -a 256 -c SHA256SUMS.txt
```

`SHA256SUMS.txt` chứng minh file không bị sửa **sau khi đóng gói**. Nó không chứng
minh nguồn gốc: nếu bạn tải gói từ nơi khác, hãy so SHA-256 của file zip với mã
người gửi cung cấp trước khi dùng.

Kiểm tra nhanh toàn bộ gói (checksum, hostname, không có chứng chỉ, không có lời
gọi mạng trong script):

```sh
sh tools/verify.sh
```

---

## 8. Giới hạn và rủi ro kỹ thuật

Đây là các giới hạn thật của phương pháp, không phải cảnh báo hình thức:

1. **MITM là giải mã TLS.** Khi bật, app proxy đọc được toàn bộ nội dung HTTPS của
   hai hostname trên, gồm cả header request do Locket gửi. Dữ liệu nằm trên máy bạn,
   nhưng ai truy cập được vào máy hoặc vào app proxy đều đọc được.
2. **CA tin cậy là quyền lớn.** Chứng chỉ CA bạn cài có thể ký cho mọi tên miền.
   Nếu private key của CA bị lộ, người khác có thể giả mạo HTTPS với thiết bị đó.
   Nên tạo CA riêng, không xuất file, xoá khi không dùng.
3. **Không có xác thực server.** Gói này không pinning, không kiểm tra certificate
   của Locket hay RevenueCat; nó dựa vào CA của app proxy.
4. **Chỉ sửa phía máy.** Script không cấp quyền gì trên server Locket, Firebase hay
   RevenueCat. Nếu app kiểm tra lại phía server hoặc đổi endpoint/schema, phần mở
   khoá có thể mất cho tới khi script được cập nhật.
5. **Phạm vi khoá đã thu hẹp có chủ đích.** 1.0.1 chỉ ghi 4 khoá trong Remote Config
   và 2 trường của entitlement `Gold`. Nếu Locket chuyển sang đọc cờ từ khoá khác,
   cần thêm khoá mới vào `js/locket-remoteconfig.js` - xem `CHANGELOG.md`.
6. **Trang tĩnh là công khai.** File `.conf` và `.js` nằm trong repo public. Không
   đặt bí mật nào (token, key, mật khẩu) vào repo.
7. **Không có cơ chế cập nhật.** Không file nào tự đổi. Sửa nội dung thì tự tính lại
   `SHA256SUMS.txt`.

---

## 9. Cập nhật

Gói là bản tĩnh: không `update-url`, không kiểm tra phiên bản, không tự tải gì về.
Muốn đổi nội dung: sửa file trong repo, push, lấy SHA mới, chạy lại
`tools/pin-version.sh`, rồi import file `.conf` đã pin.
