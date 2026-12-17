# Máy chủ kho dữ liệu Google Drive cho TUNA BUILDER ALL IN ONE

Máy chủ này giúp **bản web (GitHub Pages) và bản cài đặt** lưu dự án của mọi người dùng về **Google Drive của chủ phần mềm**.
Bản trên claude.ai không cần máy chủ này: chủ phần mềm lưu thẳng bằng trình kết nối Google Drive.

Thư mục kho: **TUNA BUILDER ALL IN ONE - Kho du lieu** (đã tạo sẵn trên Drive của chủ).

```
TUNA BUILDER ALL IN ONE - Kho du lieu/
├── _he_thong/tai_khoan.json     danh sách tài khoản kho (chỉ lưu giá trị băm, không lưu mật khẩu)
├── <tài khoản>/
│   └── <tên dự án>/
│       ├── 20261217-103000.json  mỗi lần lưu là một phiên bản, giữ 30 bản gần nhất
│       └── ...
```

## Cài đặt (làm một lần, khoảng 5 phút)

1. Mở <https://script.google.com> bằng tài khoản Google của chủ phần mềm, bấm **Dự án mới**.
2. Đặt tên dự án: `TUNA BUILDER - May chu kho Drive`.
3. Xóa nội dung có sẵn trong `Code.gs`, dán toàn bộ nội dung tệp `Code.gs` ở thư mục này, bấm **Lưu**.
4. Chọn hàm **caiDat** ở thanh trên, bấm **Chạy**. Google hỏi quyền: chọn tài khoản, **Nâng cao**, **Đi tới … (không an toàn)**, **Cho phép**
   (cảnh báo này là bình thường với tập lệnh tự viết chưa gửi Google xét duyệt).
5. Ở **Nhật ký thực thi** hiện dòng `MÃ KHO: …`. Chép mã này, giữ kín.
6. Bấm **Triển khai → Tùy chọn triển khai mới**, loại **Ứng dụng web**:
   - Thực thi với tư cách: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
   Bấm **Triển khai**, chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/…/exec`).
7. Mở phần mềm (bản web), đăng nhập tài khoản chủ, vào **Tệp → Kho Drive**:
   - dán URL vào ô **Địa chỉ máy chủ kho**, bấm **Lưu địa chỉ**;
   - mở **Nhận quyền chủ kho**, dán MÃ KHO, bấm **Nhận quyền chủ kho**.
   Gửi URL cho Claude để cài sẵn vào phần mềm, người dùng khác không phải dán.

## Sử dụng

- **Tệp → Lưu lên Drive**: lưu dự án đang mở thành một phiên bản mới.
- **Tệp → Mở từ Drive**: danh sách dự án, bấm **Phiên bản…** rồi **Mở**.
- **Tự lưu**: bật sẵn, 3 phút một lần khi dự án có thay đổi (sau khi đã kết nối kho trong phiên làm việc).
- Lệnh giọng nói: “lưu lên drive”, “mở drive”.
- Chủ kho: xem dự án của mọi người, khóa, mở khóa, xóa tài khoản kho, bật chế độ “người mới phải chờ duyệt”.

## Bảo mật

- Mật khẩu không gửi lên máy chủ; phần mềm gửi khóa dẫn xuất PBKDF2, máy chủ chỉ giữ giá trị băm SHA-256 kèm muối.
- Người dùng chỉ đọc, ghi thư mục của mình; chỉ chủ kho xem được thư mục của người khác.
- Mỗi lần lưu tối đa 25 MB, mỗi tài khoản tối đa 100 dự án, kho tối đa 300 tài khoản.
- Nghi lộ MÃ KHO: chạy hàm `doiMaKho` để tạo mã mới.
- Đổi mã nguồn máy chủ: sửa `Code.gs`, **Triển khai → Quản lý triển khai → Sửa → Phiên bản mới** (URL giữ nguyên).
