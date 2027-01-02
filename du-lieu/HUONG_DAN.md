# Dữ liệu đơn giá, định mức của TUNA BUILDER

Phần mềm trên máy khách đọc `danh-muc.json` qua GitHub Pages mỗi ngày một lần, thấy gói nào máy chưa có thì tải về. Tải về chỉ bổ sung thư viện; dự án chỉ đổi khi người dùng bấm áp dụng.

## Thêm số liệu khi có văn bản mới

1. Tạo tệp mới trong `goi/`, tên tệp trùng `id` của gói. Lấy gói cùng loại đang có làm mẫu.
2. Chạy `node du-lieu/dong-goi.mjs` để kiểm tra gói và ghi lại `danh-muc.json`.
3. Mở PR. Gộp vào `main` xong thì máy khách nhận được trong vòng một ngày.
4. Trước khi dựng bộ cài Windows hoặc bản artifact, chạy `node du-lieu/dong-goi.mjs --nhung` để bản không có mạng cũng có số mới.

## Quy tắc

- Chỉ nhập số đọc được từ văn bản hoặc trang tổng hợp có dẫn văn bản. Ghi đủ số hiệu, ngày ban hành, ngày hiệu lực, đường dẫn. Không đọc được thì bỏ trống và ghi vào `thieu`.
- Gói đã gộp vào `main` thì không sửa. Số sai: ra gói mới và ghi `"thuHoi": {"mã-gói-sai": "lý do"}` trong `danh-muc.json`. Dự án đang dùng gói đó được báo, không bị tự đổi.
- Kiểu dữ liệu do hàm `dlKiem` trong `index.html` quy định. Muốn đổi kiểu thì tăng `v` của danh mục và giữ cho bản phần mềm cũ vẫn chạy.
- Đổi tên miền thì phải sửa hằng `DLU` trong `index.html`; giữ địa chỉ cũ hoạt động cho các bản đã cài.

## Ba loại gói

| `loai` | Nội dung | Phần số liệu |
|---|---|---|
| `dm` | Định mức sửa đổi, bổ sung | `sua`: mã, tên, đơn vị, hao phí `[tên, đơn vị, số]`; `luuy`: nhóm mã có thay đổi nhưng chưa nhập số |
| `gvl` | Giá vật liệu tỉnh | `dong`: các dòng `# tỉnh\|…` và dòng giá, cùng cú pháp với bảng `gtinhdata` trong `index.html` |
| `nc` | Đơn giá nhân công | `tinh`: khu vực `kv` và 4 hàng giá theo nhóm 1 đến nhóm 4 |

Nguồn tra: vbpl.vn, moc.gov.vn, datafiles.chinhphu.vn (thông tư); giavatlieuxaydung.vn và cổng Sở Xây dựng các tỉnh (giá vật liệu, nhân công).
