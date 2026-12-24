# Locket config — bản sửa 1.0.3

Ngày: 2026-12-24 · dựa trên `hodaiduong/locket-config` (main, commit `6397bd5`, 16:14 24-12 giờ VN)

---

## 1. Trong repo đang có gì (mình đã soi lại main hôm nay)

| Thứ | Trạng thái |
|---|---|
| `js/locket-remoteconfig.js`, `js/locket-revenuecat.js` | Đã upload bản siết UA lúc 16:13–16:14 hôm nay, main = bản đó ✅ |
| `configs/*.conf` | **Vẫn pin SHA cũ `38530df72c...`** → điện thoại tải về đúng 2 file JS **cũ** (chưa siết UA) |
| `configs/pinned/` | **Không có trong repo** → bạn chưa chạy `sh tools/pin-version.sh <sha>` |
| `VERSION`, `SHA256SUMS.txt` | Còn là 1.0.1, checksum không khớp file JS mới → `sh tools/verify.sh` sẽ fail |
| README | Còn 4 chỗ ghi owner `daiho007` (sai) — bản này đã sửa hết |

Tức là: **default branch có code mới, nhưng cái .conf bạn import vẫn trỏ về commit cũ**.
Chỉ cần commit mới → pin lại → import lại là phần đó xong.

---

## 2. Vì sao vẫn chưa lên Gold — nghi can số 1 (đã sửa trong 1.0.3)

**Thiếu `header-del If-None-Match` cho `firebaseremoteconfig.googleapis.com`.**

Firebase Remote Config SDK lưu ETag của lần fetch trước, lần sau gửi kèm `If-None-Match`.
Google thấy ETag còn khớp → trả **`304 Not Modified`, không có body**.
Script chỉ chạy khi status = 200 và có body → **304 đi thẳng về app**, app dùng lại cấu hình cũ (Gold = tắt) → không bao giờ lên Gold, dù script tải được, CA đã tin cậy, MITM đã bật.

Bản 1.0.1 chỉ xoá `x-revenuecat-etag` của RevenueCat, quên đúng cái này của Firebase RC.
1.0.3 thêm:

```
http-request '^https?://firebaseremoteconfig\.googleapis\.com/.+' header-del If-None-Match
http-request '^https?://firebaseremoteconfig\.googleapis\.com/.+' header-del if-none-match
```

## 3. Nghi can số 2: `raw.githubusercontent.com` bị ISP chặn

Mạng VN nhiều nhà chặn host này. Script không tải được → không chạy gì cả.
**Cách kiểm 10 giây:** mở Safari trên iPhone 1 trong 2 link sau, phải **hiện ra mã JS**, không phải trang trắng / lỗi:

- https://raw.githubusercontent.com/hodaiduong/locket-config/6397bd5637d3125eb025c030fd93042e696c03d3/js/locket-remoteconfig.js
- https://cdn.jsdelivr.net/gh/hodaiduong/locket-config@6397bd5637d3125eb025c030fd93042e696c03d3/js/locket-remoteconfig.js

Link đầu trắng → dùng link thứ hai. Gói này đã có sẵn cặp conf jsDelivr:
`configs/pinned/locket-mitm-on-jsd.conf`.

## 4. Nghi can số 3: app còn cache Remote Config / RevenueCat cũ

Sau khi sửa xong mà mở app vẫn chưa Gold:
**xoá hẳn app Locket rồi cài lại** (không chỉ vuốt khỏi đa nhiệm — cache Remote Config nằm trong bộ nhớ app, chỉ cài lại mới chắc chắn fetch mới từ đầu).
Lần mở đầu tiên sau khi cài lại phải có proxy chạy + MITM bật + CA Full Trust.

## 5. Nghi can số 4: CA / MITM

- Shadowrocket → Cài đặt chung → Giới thiệu → **Cài đặt chứng chỉ tin cậy** → bật **Full Trust** cho chứng chỉ Shadowrocket.
- Trong app: MITM đang bật.
- Kiểm trong **log Shadowrocket**: phải thấy dòng request `firebaseremoteconfig.googleapis.com/...` trả **200** (nếu thấy **304** = chưa áp conf mới) và `api.revenuecat.com/v1/subscribers/...` trả 200.

---

## 6. Đã sửa gì trong 1.0.3

| # | Thay đổi | Lý do |
|---|---|---|
| 1 | Xoá `If-None-Match` trên request Firebase RC (`[Header Rewrite]`) | Ép Google trả body 200 để script sửa được (mục 2) |
| 2 | UA đổi về `/\\bLocket|com\\.locketcamera/i` | Bản 1.0.2 siết quá tay: `^Locket/` hụt UA kiểu `LocketCamera/1.0`, `Locket-iOS/...` → script bỏ qua toàn bộ request của Locket. Bản này chặn `NotLocket` mà vẫn bắt đúng app |
| 3 | `tools/pin-version.sh` sinh thêm 2 conf jsDelivr | Fallback khi raw bị chặn |
| 4 | README sửa `daiho007` → `hodaiduong` | 4 chỗ sai owner |

Không thêm khoá nào, không thêm host nào, không gửi dữ liệu đi đâu, không log/không lưu gì.

---

## 7. Làm theo thứ tự này

**Bước 1 — đẩy lên repo** (GitHub web, kéo cả thư mục thay cho bản cũ):
- `js/locket-remoteconfig.js`
- `js/locket-revenuecat.js`
- `configs/locket.conf`
- `configs/locket-mitm-on.conf`
- `tools/pin-version.sh`
- `VERSION`, `CHANGELOG.md`, `README.md`, `README-FIX.md`, `SHA256SUMS.txt`

**Bước 2 — lấy commit SHA** của commit vừa tạo (đủ 40 ký tự) rồi chạy trên máy tính (trong thư mục gói):

```
sh tools/pin-version.sh <commit-sha>
```

→ sinh 4 file trong `configs/pinned/`:
- `locket-mitm-on.conf` (raw) ← import file này
- `locket-mitm-on-jsd.conf` (jsDelivr) ← dùng nếu raw bị chặn
- `locket.conf`, `locket-jsd.conf` (MITM tắt)

**Bước 3 — import vào Shadowrocket** file `configs/pinned/locket-mitm-on.conf` (hoặc bản `-jsd`).

> Muốn thử ngay trước khi push? Cứ import luôn `configs/pinned/locket-mitm-on.conf` trong gói này — nó đã trỏ `6397bd5` (main **hiện tại** của repo) và đã có dòng xoá `If-None-Match`. Chỉ thiếu mỗi phần UA nới; hết Gold thì push rồi pin lại.

**Bước 4 — CA**: cài chứng chỉ Shadowrocket nếu chưa, bật Full Trust.

**Bước 5 — xoá app Locket, cài lại**, mở khi proxy đang chạy.

**Bước 6 — kiểm log Shadowrocket**:
- `firebaseremoteconfig...` → **200** (không phải 304)
- `api.revenuecat.com/v1/subscribers/...` → **200**
- thấy 2 dòng script `locket_remote_config`, `locket_revenuecat` chạy (nếu Shadowrocket có hiện)

Vẫn không Gold thì gửi mình: ảnh chụp **log Shadowrocket** (mấy dòng của 2 host trên) + **User-Agent** app gửi — mình sẽ biết đúng nó lệch ở đâu chứ không đoán nữa.

---

## 8. Ghi chú bảo mật (mày lo lúc trước)

- UA check: chặn `NotLocket` (bản 1.0.2), nhưng vẫn nhận `Locket`, `LocketCamera/…`, `Locket-iOS/…`, `com.locketcamera…` — không hụt app thật.
- Chỉ đúng 2 hostname bị giải mã (`firebaseremoteconfig.googleapis.com`, `api.revenuecat.com`), mọi thứ khác `FINAL,DIRECT`.
- Gói không kèm CA, không kèm key, không log, không lưu, không gọi mạng từ script.
- Đừng chia sẻ chứng chỉ CA của Shadowrocket cho ai; ai có CA đó mới giải mã được traffic của mày.
