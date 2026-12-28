# Bộ cài Windows, chạy không cần mạng

Phần mềm nằm trọn trong một tệp `TUNA_BUILDER.exe` (khung cửa sổ Wails, hiển thị bằng Microsoft Edge WebView2 có sẵn trong Windows 10, 11). Không sửa phần mềm ở đây: `chuan-bi.mjs` lấy `index.html` ở gốc kho mã, thay phông Google bằng phông đóng gói sẵn và chèn `cau-noi.js`. Nếu `index.html` có thêm thẻ tải từ mạng, bước này dừng lại và báo lỗi.

## Dựng bộ cài

    ./dung.sh 2026.12.28.0

Cần Node, Go từ 1.24 và NSIS. Kết quả: `ra/Cai_dat_TUNA_BUILDER_ALL_IN_ONE.exe`. Dựng lại mỗi khi `index.html` đổi. Mỗi lần sửa thư mục này, GitHub Actions tự dựng, cài thử trên Windows, chặn mạng và kiểm tra (`kiem-tra/thu.mjs`).

## Khi dùng

- Cài cho người dùng Windows đang mở máy, không cần quyền quản trị. Cài đè lên bản cũ thì dự án vẫn còn.
- Dự án lưu ở `%LOCALAPPDATA%\TUNA BUILDER ALL IN ONE`, gỡ phần mềm vẫn giữ lại.
- Lần đăng nhập đầu tiên trên mỗi máy cần mạng. Sau đó dùng không mạng được số ngày ghi ở `SRV_OFF` trong `index.html`.
- Cần mạng: lưu lên máy chủ, duyệt tài khoản, đọc chính tả bằng giọng nói của Windows.
- Bộ cài chưa có chữ ký số nên Windows SmartScreen có thể cảnh báo ở lần mở đầu.
