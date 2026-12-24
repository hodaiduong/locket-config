# Locket config — bản sửa (1.0.2-fix)

Ngày: 2026-12-23 · Dựa trên repo `hodaiduong/locket-config` (HEAD `38530df72cc3bd8a5ab4a282db9ef8c7b21e37fd`)

## 1. Vì sao chưa lên Gold — tìm ra 2 lỗi chặn script

| # | Lỗi | Hệ quả |
|---|-----|--------|
| 1 | `.conf` trỏ `raw.githubusercontent.com/**daiho007**/locket-config/...` — repo thật giờ là `hodaiduong/locket-config`. Link raw của `daiho007` trả **404** (GitHub chỉ redirect trên web, raw không redirect). | Script không tải được |
| 2 | Trong 2 file `.conf` vẫn còn nguyên `__COMMIT_SHA__` (chưa chạy `tools/pin-version.sh`). | URL chứa `__COMMIT_SHA__` → **404** |

Cả 2 lỗi đều làm Shadowrocket không tải được script → response Remote Config / RevenueCat trả nguyên bản gốc → app không thấy Gold.

Đã kiểm tra: link raw với đúng owner + đúng SHA trả 200 và khớp SHA256SUMS của repo:
- https://raw.githubusercontent.com/hodaiduong/locket-config/38530df72cc3bd8a5ab4a282db9ef8c7b21e37fd/js/locket-remoteconfig.js (8289 bytes, 200)
- https://raw.githubusercontent.com/hodaiduong/locket-config/38530df72cc3bd8a5ab4a282db9ef8c7b21e37fd/js/locket-revenuecat.js (6527 bytes, 200)

## 2. Cách áp dụng (dùng ngay)

1. Import file `configs/locket-mitm-on.conf` (đã pin SHA thật, `enable = true`).
2. Trong Shadowrocket: cài CA của Shadowrocket → Cài đặt chung → Giới thiệu → Cài đặt chứng chỉ tin cậy → bật **Full Trust** cho chứng chỉ Shadowrocket.
3. Tắt hẳn Locket (vuốt khỏi đa nhiệm) rồi mở lại. Không ăn thì xoá app cài lại.
4. Kiểm tra nhanh: mở Safari 2 link raw ở trên — phải hiện ra mã JS, không phải trang trắng/404.

> Nếu Safari mở link raw mà trắng/không tải (mạng VN hay chặn `raw.githubusercontent.com`): đó là lý do thứ 3 phải xử lý. Khi đó đổi `script-path=` sang chỗ host khác (ví dụ host zaka-net đang chạy) — nói mình để đưa 2 file JS mới lên đó.

## 3. Về vấn đề bảo mật (mục 3.1 bạn gửi)

**Lỗi:** kiểm tra UA quá lỏng — `ua.indexOf("Locket") !== -1`. Nghĩa là bất kỳ app nào có chữ "Locket" ở bất kỳ đâu trong User-Agent (kể cả tên kiểu `NotLocket/1`) cũng lọt vào và response của app đó bị script sửa.

**Đã siết trong `js/` của gói này** (cả 2 script):
```js
var UA_PATTERN = /^(?:Locket|com\.locketcamera)(?:[\/\s-]|$)/i;
...
if (!UA_PATTERN.test(String(ua).trim())) { passThrough(raw); return; }
```
UA phải **bắt đầu bằng** `Locket/…` (hoặc `com.locketcamera/…`), không còn khớp giữa chuỗi.

Lưu ý: bản `configs/locket-mitm-on.conf` đang pin vào SHA **38530df** — tức bản JS **cũ** (chưa siết UA) vì repo chưa có bản mới. Muốn dùng bản đã siết UA thì làm thêm bước 4 bên dưới (commit rồi pin lại).

## 4. Đưa bản siết UA lên GitHub (tuỳ chọn, nên làm)

```sh
# copy js/locket-remoteconfig.js và js/locket-revenuecat.js vào repo, rồi:
git add js && git commit -m "siết kiểm tra User-Agent" && git push
SHA=$(git ls-remote https://github.com/hodaiduong/locket-config.git HEAD | cut -f1)
sh tools/pin-version.sh "$SHA"     # sinh configs/pinned/*.conf với SHA mới
# import configs/pinned/locket-mitm-on.conf
```
`tools/pin-version.sh` trong gói này đã sửa owner `hodaiduong` (bản gốc vẫn in `daiho007`).

Nếu sau khi siết UA mà Locket **lại không lên Gold**: UA thật của Locket có thể khác dạng mình đoán. Mở log request `firebaseremoteconfig.googleapis.com` trong Shadowrocket, xem `User-Agent` rồi chỉnh `UA_PATTERN` cho khớp (hoặc gửi mình xem).

## 5. MITM bật liên tục thì sao?

- Chỉ 2 hostname bị giải mã: `firebaseremoteconfig.googleapis.com` và `api.revenuecat.com`. `[Rule] FINAL,DIRECT` → toàn bộ traffic khác đi thẳng, không qua proxy.
- App khác có dùng RevenueCat: script thấy UA không phải Locket → trả nguyên body, không sửa gì.
- Tác động phụ duy nhất với app khác: `[Header Rewrite]` xoá `x-revenuecat-etag` áp cho mọi request `api.revenuecat.com/.../receipts|subscribers` → server trả full body thay vì 304 (tải nhiều hơn chút, không lỗi, không đổi nội dung).
- Rủi ro thật cần biết: chứng chỉ CA của Shadowrocket phải được bật tin cậy toàn hệ thống → bất kỳ profile/proxy nào bạn import sau này cũng có thể dùng CA đó để giải mã các host nó khai báo. Vì việc này chỉ mở đúng 2 host nên rủi ro thấp; muốn gọn thì tắt MITM khi không dùng Locket.
- Đừng chia sẻ file CA/private key của Shadowrocket (gói này không chứa CA).
- Tốn pin: nhẹ, vì không đổi DNS, không bắt traffic ngoài 2 host.

**Kết luận:** bật liên tục ổn, chấp nhận được — miễn là `hostname` giữ đúng 2 host như config này.

## 6. File trong gói

```
locket-fix/
├── README-FIX.md
├── configs/
│   ├── locket-mitm-on.conf   → đã sửa owner + pin SHA thật, MITM bật
│   └── locket.conf           → như trên nhưng MITM tắt (mặc định an toàn)
├── js/
│   ├── locket-remoteconfig.js → bản đã siết kiểm tra UA
│   └── locket-revenuecat.js   → bản đã siết kiểm tra UA
└── tools/
    └── pin-version.sh         → đã sửa owner thành hodaiduong
```
