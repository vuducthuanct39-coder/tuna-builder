# Máy chủ tài khoản và dự án TUNA BUILDER ALL IN ONE

Chạy trên Cloud Server (VPS) Ubuntu 24.04, từ 1 CPU và 2 GB RAM. Gồm nginx, PHP 8.3 và SQLite.

| Tệp | Công dụng |
|---|---|
| `api/index.php` | Toàn bộ phần máy chủ: tài khoản, duyệt, gia hạn, khóa, lưu và chia sẻ dự án, bản quyền theo máy |
| `cai-dat.sh` | `xem`: xem máy đang có gì. `cai [tên miền]`: cài hoặc cập nhật, giữ nguyên dữ liệu |
| `go-claw.sh` | Liệt kê OpenClaw trên máy; thêm `xoa` để gỡ hẳn |
| `nguon/srv.js`, `nguon/ban-quyen.js`, `nguon/cong-tac.js`, `nguon/patch.py` | Phần nối trong phần mềm (tài khoản, lưu dự án; bản quyền theo máy; nhiều người cùng làm): `patch.py index.html https://<tên miền>/api/` để bật |
| `thu/` | Bộ thử tự động: `ghep.mjs` (lõi ghép), `nhieu-nguoi.mjs` (ba trình duyệt trên máy chủ tạm), `ban-quyen.mjs` (nhiều máy giả lập, có mạng và mất mạng) |

## Cài đặt

```bash
curl -fsSLO https://raw.githubusercontent.com/vuducthuanct39-coder/tuna-builder/main/may-chu-inet/cai-dat.sh
bash cai-dat.sh xem
bash cai-dat.sh cai ten-mien-cua-anh.vn
```

Tên miền cần có bản ghi A trỏ về IP máy chủ trước khi cài. Không ghi tên miền thì dùng tạm `<ip>.sslip.io`.
Sau đó mở phần mềm, chọn **Kích hoạt chủ**, nhập mã chủ để tạo tài khoản chủ. Quên mật khẩu chủ cũng làm lại bước này.

## Nhiều người cùng làm một dự án

- Người tạo bấm **Tệp > Cùng làm, lịch sử**, nhập tên tài khoản và chọn **Được sửa** hoặc **Chỉ xem**. Ai mở dự án đó thì thấy thay đổi của nhau sau vài giây.
- Mỗi lần sửa chỉ gửi phần thay đổi. Hai người sửa hai chỗ thì giữ cả hai; sửa trùng đúng một số liệu thì lấy của người gửi sau và báo cho người đó. Một người xóa trong khi người kia đang sửa thì giữ lại.
- Mất mạng vẫn làm tiếp, có mạng thì tự ghép.
- Lịch sử giữ 3.000 thay đổi gần nhất của mỗi dự án: ai sửa, lúc nào, số cũ và số mới. Đảo lại được từng thay đổi, hoặc đưa cả dự án về một thời điểm còn trong 30 bản lưu đầy đủ gần nhất.
- Cập nhật máy chủ bằng cách chạy lại `cai-dat.sh cai`; dữ liệu cũ tự nâng cấp. Máy chủ chưa cập nhật thì phần mềm vẫn lưu cả dự án như trước.

## Bản quyền theo máy

**Bật lần đầu** (sau khi chạy lại `cai-dat.sh cai` để cập nhật máy chủ): đăng nhập tài khoản chủ, vào **Tệp > Bản quyền, mã máy**, đánh dấu **Bật bản quyền theo máy**, nhập mã chủ, bấm **Lưu**. Chưa bật thì mọi tài khoản dùng như trước. Tắt lại lúc nào cũng được.

- Mặc định mỗi tài khoản 3 máy, mất mạng dùng tiếp 7 ngày. Đổi được mức chung và đặt riêng từng tài khoản. Trên cùng một máy tính, bản cài đặt và mỗi trình duyệt tính là một máy.
- Khách đăng nhập máy nào thì máy đó tự được ghi vào; đủ số máy thì máy sau chỉ xem. Khách tự gỡ máy cũ tối đa 3 lần trong 30 ngày. Máy quá 60 ngày không dùng tự nhường chỗ.
- Chủ gỡ hoặc chặn từng máy. Máy bị gỡ sẽ tự vào lại nếu còn chỗ; muốn cấm hẳn thì bấm **Chặn**.
- Gia hạn trực tuyến: khách bấm **Gửi yêu cầu gia hạn**, chủ thấy yêu cầu khi đăng nhập và bấm **Gia hạn** sau khi thu phí; máy khách tự nhận hạn mới trong khoảng 5 phút, không phải cài lại.
- Máy không bao giờ có mạng: khách đọc mã máy ở màn hình đăng nhập, chủ cấp mã kích hoạt. Mã này không thu hồi được trước hạn.

**Bước siết cuối:** sau khi đã bật trên máy chủ thật và các máy đang dùng đã vào mạng ít nhất một lần, đổi `BQ_BUOC` thành `true` trong `nguon/ban-quyen.js`, chạy `patch.py index.html` rồi dựng lại bộ cài. Từ đó dùng khi mất mạng luôn cần giấy phép có chữ ký; trước đó, người sửa được tệp dữ liệu trên máy còn có thể xóa giấy phép để quay về cách kiểm tra cũ.

**Giới hạn:** phần mềm chạy trên máy khách và mã nguồn công khai, nên người biết lập trình vẫn có thể sửa mã để bỏ kiểm tra trên máy của họ. Phần máy chủ (lưu dự án, cùng làm) thì không vượt được bằng cách đó, trừ khi dùng tài khoản và mã máy hợp lệ của người khác.

Khóa ký giấy phép nằm trong `tuna.db`. Khôi phục từ bản sao lưu thì khóa đi theo; cài máy chủ mới không có dữ liệu cũ thì bật lại bằng mã chủ một lần. Đổi tên miền không ảnh hưởng.

## Dữ liệu

- `/var/lib/tuna/tuna.db` và `/var/lib/tuna/du-an/`: dữ liệu đang dùng.
- `/var/backups/tuna/<ngày>/`: sao lưu hằng ngày, giữ 7 bản, nằm cùng ổ đĩa với dữ liệu. Cần thêm bản sao lưu của nhà cung cấp máy chủ để phòng hỏng ổ đĩa.
- Dự án bị xóa được giữ thêm 30 ngày rồi mới xóa hẳn. Khi xóa cả tài khoản thì chỉ giữ 5 ngày; các bản sao lưu cũ hết sau 7 ngày tiếp theo. Bản ghi đồng ý của tài khoản đã xóa giữ 5 năm.

Khôi phục: dừng `php8.3-fpm`, chép `tuna.db` và `du-an/` từ bản sao lưu về `/var/lib/tuna`, xóa `tuna.db-wal` và `tuna.db-shm` nếu có, `chown -R tuna:tuna /var/lib/tuna`, bật lại `php8.3-fpm`.
