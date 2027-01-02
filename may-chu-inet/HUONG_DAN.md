# Máy chủ tài khoản và dự án TUNA BUILDER ALL IN ONE

Chạy trên Cloud Server (VPS) Ubuntu 24.04, từ 1 CPU và 2 GB RAM. Gồm nginx, PHP 8.3 và SQLite.

| Tệp | Công dụng |
|---|---|
| `api/index.php` | Toàn bộ phần máy chủ: tài khoản, duyệt, gia hạn, khóa, lưu và chia sẻ dự án |
| `cai-dat.sh` | `xem`: xem máy đang có gì. `cai [tên miền]`: cài hoặc cập nhật, giữ nguyên dữ liệu |
| `go-claw.sh` | Liệt kê OpenClaw trên máy; thêm `xoa` để gỡ hẳn |
| `nguon/srv.js`, `nguon/cong-tac.js`, `nguon/patch.py` | Phần nối trong phần mềm (tài khoản, lưu dự án; nhiều người cùng làm): `patch.py index.html https://<tên miền>/api/` để bật |
| `thu/` | Bộ thử tự động: `ghep.mjs` (lõi ghép), `nhieu-nguoi.mjs` (ba trình duyệt trên máy chủ tạm) |

## Cài đặt

```bash
curl -fsSLO https://raw.githubusercontent.com/vuducthuanct39-coder/tuna-builder/main/may-chu-inet/cai-dat.sh
bash cai-dat.sh xem
bash cai-dat.sh cai ten-mien-cua-anh.vn
```

Tên miền cần có bản ghi A trỏ về IP máy chủ trước khi cài. Không ghi tên miền thì dùng tạm `<ip>.sslip.io`.
Sau đó mở phần mềm, chọn **Kích hoạt chủ**, nhập mã chủ để tạo tài khoản chủ. Quên mật khẩu chủ cũng làm lại bước này.

## Dùng thử và đăng ký mua

- Người mới đăng ký được tự mở dùng thử 14 ngày. Chủ đổi số ngày (0 = tắt, chờ duyệt như trước) trong phần mềm: **Tệp > Người dùng > Tài khoản**.
- Mỗi số điện thoại hoặc email dùng thử một lần; đăng ký lại thì tài khoản chờ duyệt. Chủ cho dùng thử thêm bằng nút **Dùng thử lại**.
- Người bấm **Gửi đăng ký mua** hiện đầu danh sách tài khoản kèm ngày gửi. Thu phí xong bấm **Duyệt**: hạn tính từ ngày duyệt, bản xuất hết dấu.
- Tài khoản dùng thử lưu tối đa 5 dự án, 50 MB. Dấu trên tệp xuất do phần mềm trên trình duyệt đóng, không phải máy chủ.
- Trang bán hàng ở `gioi-thieu/`; giá, thời hạn, thông tin đơn vị điền tại `gioi-thieu/thong-tin.js`.

## Nhiều người cùng làm một dự án

- Người tạo bấm **Tệp > Cùng làm, lịch sử**, nhập tên tài khoản và chọn **Được sửa** hoặc **Chỉ xem**. Ai mở dự án đó thì thấy thay đổi của nhau sau vài giây.
- Mỗi lần sửa chỉ gửi phần thay đổi. Hai người sửa hai chỗ thì giữ cả hai; sửa trùng đúng một số liệu thì lấy của người gửi sau và báo cho người đó. Một người xóa trong khi người kia đang sửa thì giữ lại.
- Mất mạng vẫn làm tiếp, có mạng thì tự ghép.
- Lịch sử giữ 3.000 thay đổi gần nhất của mỗi dự án: ai sửa, lúc nào, số cũ và số mới. Đảo lại được từng thay đổi, hoặc đưa cả dự án về một thời điểm còn trong 30 bản lưu đầy đủ gần nhất.
- Cập nhật máy chủ bằng cách chạy lại `cai-dat.sh cai`; dữ liệu cũ tự nâng cấp. Máy chủ chưa cập nhật thì phần mềm vẫn lưu cả dự án như trước.

## Dữ liệu

- `/var/lib/tuna/tuna.db` và `/var/lib/tuna/du-an/`: dữ liệu đang dùng.
- `/var/backups/tuna/<ngày>/`: sao lưu hằng ngày, giữ 7 bản, nằm cùng ổ đĩa với dữ liệu. Cần thêm bản sao lưu của nhà cung cấp máy chủ để phòng hỏng ổ đĩa.
- Dự án bị xóa được giữ thêm 30 ngày rồi mới xóa hẳn. Khi xóa cả tài khoản thì chỉ giữ 5 ngày; các bản sao lưu cũ hết sau 7 ngày tiếp theo. Bản ghi đồng ý của tài khoản đã xóa giữ 5 năm.

Khôi phục: dừng `php8.3-fpm`, chép `tuna.db` và `du-an/` từ bản sao lưu về `/var/lib/tuna`, xóa `tuna.db-wal` và `tuna.db-shm` nếu có, `chown -R tuna:tuna /var/lib/tuna`, bật lại `php8.3-fpm`.
