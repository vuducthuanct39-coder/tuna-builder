/* THÔNG TIN BÁN HÀNG: điền vào giữa hai dấu nháy, để trống thì trang ghi "đang cập nhật".
   Khi chưa đủ các mục có dấu (*), trang tự báo máy tìm kiếm đừng đưa lên kết quả. */
const BAN_HANG = {
  gia: '',        // (*) ví dụ: '1.000.000 đồng'
  donViGia: 'một tài khoản', // tính theo cái gì
  thoiHan: '',    // (*) ví dụ: '12 tháng'
  donVi: '',      // (*) tên đơn vị cung cấp
  daiDien: '',    // người đại diện
  mst: '',        // mã số thuế
  diaChi: '',     // (*)
  dienThoai: '',  // (*)
  email: '',      // (*)
  zalo: '',       // đường dẫn nhóm hoặc trang Zalo, ví dụ: 'https://zalo.me/...'
  mayChu: 'https://103-72-98-15.sslip.io/api/', // địa chỉ máy chủ, dùng để lấy đúng số ngày dùng thử
};
