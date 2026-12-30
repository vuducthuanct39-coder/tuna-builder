# Phát hành bản mới

Khách mở phần mềm (có mạng) thì phần mềm đọc `phien-ban.json` ở gốc trang web, thấy bản mới hơn thì báo và cho bấm **Cập nhật**. Mất mạng thì không báo gì, dùng bình thường.

| Nơi dùng | Khi bấm Cập nhật |
|---|---|
| Bộ cài Windows | Tải bộ cài, kiểm chữ ký và mã SHA-256, đóng phần mềm, cài đè, mở lại. Dự án giữ nguyên |
| Trang web | Lưu dự án đang mở rồi tải lại trang |
| Tệp HTML chép về máy | Tải tệp mới, người dùng tự chép đè |
| claude.ai | Không báo, trang luôn là bản mới nhất |

## Các bước

1. **Đánh số bản.** `node phat-hanh/phat-hanh.mjs ban 2026.12.30.1`, commit, gộp vào `main` (gộp chung với thay đổi khác cũng được). GitHub Actions "Bản cài Windows" dựng bộ cài, thử trên Windows, đạt thì tự đăng ở mục Releases. Số bản không đổi, hoặc lần là 0, thì không đăng gì.
2. **Báo cho khách.** Khi Releases đã có bản đó: `node phat-hanh/phat-hanh.mjs bao 2026.12.30.1 <tệp khóa> "Điểm mới 1" "Điểm mới 2"`, commit `phien-ban.json`, gộp. Trang web cập nhật xong (khoảng 1 phút) là khách được báo. Điểm mới viết cho khách đọc, ngắn gọn.

Chưa làm bước 2 thì khách chưa được báo, nên có thể tự cài thử bản vừa đăng trước.

## Khóa ký

Phần `win` được ký Ed25519. Phần mềm giữ khóa công khai (`khoaKy` trong `ban-cai-windows/capnhat.go`), chỉ nhận bộ cài có chữ ký đúng, nên người khác thay được tệp trên trang cũng không cài được mã lạ vào máy khách. **Không đưa khóa bí mật vào kho mã.** Mất khóa thì phải tạo khóa mới và từng khách phải tự cài lại một lần; lộ khóa thì đổi khóa ngay.

## Đổi tên miền

Sửa một dòng `PBM_NGUON` trong `index.html`. Bản đã cài ở máy khách vẫn hỏi địa chỉ cũ, nên giữ `phien-ban.json` ở địa chỉ cũ cho tới khi khách cập nhật hết. Bộ cài có thể đặt ở máy chủ khác, chỉ cần https: đổi `win.tep` trong `phat-hanh.mjs`, vì địa chỉ tải cũng được ký.
Thử trên một máy: `localStorage.setItem('tuna-pbm-nguon', 'https://…/phien-ban.json')`.
