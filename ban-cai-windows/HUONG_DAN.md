# Bộ cài Windows, chạy không cần mạng

Phần mềm nằm trọn trong một tệp `TUNA_BUILDER.exe` (khung cửa sổ Wails, hiển thị bằng Microsoft Edge WebView2 có sẵn trong Windows 10, 11). Không sửa phần mềm ở đây: `chuan-bi.mjs` lấy `index.html` ở gốc kho mã, thay phông Google bằng phông đóng gói sẵn và chèn `cau-noi.js`. Nếu `index.html` có thêm thẻ tải từ mạng, bước này dừng lại và báo lỗi.

## Dựng bộ cài

    ./dung.sh 2026.12.28.0

Cần Node, Go từ 1.24, NSIS và mạng (lần đầu tải thư viện, mô hình giọng nói khoảng 60 MB). Kết quả: `ra/Cai_dat_TUNA_BUILDER_ALL_IN_ONE.exe`. Dựng lại mỗi khi `index.html` đổi. Mỗi lần sửa thư mục này, GitHub Actions tự dựng, cài thử trên Windows, chặn mạng và kiểm tra (`kiem-tra/thu.mjs`).

## Khi dùng

- Cài cho người dùng Windows đang mở máy, không cần quyền quản trị. Cài đè lên bản cũ thì dự án vẫn còn.
- Dự án lưu ở `%LOCALAPPDATA%\TUNA BUILDER ALL IN ONE`, gỡ phần mềm vẫn giữ lại. Mỗi thay đổi ghi ngay vào `du-lieu.json` trong thư mục đó, vì WebView2 chậm ghi xuống đĩa, đóng phần mềm ngay sẽ mất phần vừa làm.
- Lần đăng nhập đầu tiên trên mỗi máy cần mạng. Sau đó dùng không mạng được số ngày ghi ở `SRV_OFF` trong `index.html`.
- Cần mạng: lưu lên máy chủ, duyệt tài khoản.
- Bộ cài chưa có chữ ký số nên Windows SmartScreen có thể cảnh báo ở lần mở đầu.

## Giọng nói không cần mạng

Bấm Giọng nói là phần mềm nghe ngay trên máy, âm thanh không gửi đi đâu. Mã ở `giong-noi/`:

- `nghe-tai-may.js` lấy tiếng từ micro, cùng cách gọi với `SpeechRecognition` của trình duyệt nên `index.html` dùng được luôn.
- `tho-nghe.mjs` chạy ở luồng phụ: tách từng câu nói rồi đổi thành chữ bằng `nhan-dang.mjs`.
- `tu-vung.txt` là các câu lệnh gợi ý. **Thêm lệnh nói mới vào phần mềm thì thêm câu nói vào tệp này**, nhờ vậy nghe đúng hơn hẳn. `sua-chu.mjs` đưa câu nghe hơi lệch về câu lệnh gần âm nhất; thử bằng `node --test kiem-tra/sua-chu.test.mjs`.
- Phần hiểu câu nói (từ địa phương, nói lẫn âm, câu nhiều bước, số và đơn vị) nằm trong `index.html`, khối `NH`, dùng chung cho bản web và bản cài. Lệnh mới thì thêm cả vào danh sách `CAU` của khối này; thử bằng `node --test kiem-tra/nghe-hieu.test.mjs`.
- Mô hình do `tai-mo-hinh.sh` tải về, không để trong kho mã. Nguồn, giấy phép (Apache 2.0, MIT): `giong-noi/GIAY-PHEP.txt`.

Mô hình nạp khi bấm Giọng nói lần đầu. Không nạp được thì phần mềm mở bảng đọc chính tả của Windows như trước (cần mạng).

## Tự cập nhật

`capnhat.go` đọc thông tin bản mới, tải bộ cài vào `%LOCALAPPDATA%\TUNA BUILDER ALL IN ONE\cap-nhat`, kiểm chữ ký rồi chạy bộ cài với `/CAPNHAT` (chỉ hiện thanh tiến trình, xong tự mở lại phần mềm). Cách phát hành: `../phat-hanh/HUONG_DAN.md`. Thử: `go test luu.go luu_test.go capnhat.go capnhat_test.go`; GitHub Actions thử nâng từ bản cũ lên bản mới trên Windows (`kiem-tra/thu-cap-nhat.mjs`).
