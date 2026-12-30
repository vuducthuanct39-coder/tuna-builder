// node --test ban-cai-windows/kiem-tra/nghe-hieu.test.mjs
// Thử phần nghe hiểu câu nói trong index.html (khối NH): câu nghe được -> các bước phần mềm sẽ làm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const NH = new Function(html.split('/*NH-DAU*/')[1].split('/*NH-CUOI*/')[0] + ';return NH')();
const thu = (ten, ds) => test(ten, () => { for (const [nghe, ...buoc] of ds) assert.deepEqual(NH.hieu(nghe).b, buoc, nghe); });

thu('Câu nhiều bước', [
  ['vẽ nhà 3 tầng 5x20 rồi xuất PDF', 'vẽ nhà 3 tầng 5 x 20', 'xuất pdf'],
  ['Vẽ nhà ba tầng năm nhân hai mươi, sau đó xuất PDF và DXF.', 'vẽ nhà 3 tầng 5 x 20', 'xuất pdf', 'xuất dxf'],
  ['vẽ nhà 5x20 xuất pdf', 'vẽ nhà 5 x 20', 'xuất pdf'],
  ['thêm 2 tầng rồi lợp mái rồi xem 3D', 'thêm tầng', 'thêm tầng', 'lợp mái', 'xem 3d'],
  ['mở dự toán, tiến độ', 'mở dự toán', 'mở tiến độ'],
  ['thêm cửa đi và cửa sổ', 'thêm cửa đi', 'thêm cửa sổ'],
  ['chuyển tầng hai sau đó vẽ phòng bốn nhân năm tại sáu không tiếp theo thêm cửa đi', 'chuyển tầng 2', 'vẽ phòng 4 x 5 tại 6 0', 'thêm cửa đi'],
  ['ve nha 3 tang 5x20 roi xuat pdf', 've nha 3 tang 5 x 20', 'xuat pdf'],
]);
thu('Không tách nhầm', [
  ['giai đoạn tiếp theo', 'giai đoạn tiếp theo'], ['bao lâu thì xong', 'bao lâu thì xong'], ['nhập xuất tồn', 'nhập xuất tồn'],
  ['phiếu xuất kho', 'phiếu xuất kho'], ['xuất bản vẽ mặt bằng và mặt cắt', 'xuất bản vẽ mặt bằng và mặt cắt'], ['mô phỏng tiến độ', 'mô phỏng tiến độ'],
  ['chi phí', 'chi phí'], ['phiếu chi', 'phiếu chi'], ['quản lý vật tư', 'quản lý vật tư'], ['thêm cửa đi', 'thêm cửa đi'],
  ['giá xi măng tháng này ở hà nội là bao nhiêu', 'giá xi măng tháng này ở hà nội là bao nhiêu'], ['ve nha 12 x 9', 've nha 12 x 9'],
]);
thu('Nói lẫn âm, sai dấu', [
  ['dẽ nhà mười hai nhân chín', 'vẽ nhà 12 x 9'], ['suất bản dẽ', 'xuất bản vẽ'], ['đặt cộc tại giao chục', 'đặt cột tại giao trục'],
  ['đặt cọc tại 5 5', 'đặt cọc tại 5 5'], ['xem mặc bằng tần hai', 'xem mặt bằng tầng 2'], ['thêm cửa xổ', 'thêm cửa sổ'],
  ['thêm tần', 'thêm tầng'], ['tạo nưới trục', 'tạo lưới trục'], ['dừng soay', 'dừng xoay'], ['xem tiến đọ', 'xem tiến độ'],
  ['mỡ dự toán', 'mở dự toán'], ['bố chí nội thấc', 'bố trí nội thất'], ['vẽ tườn', 'vẽ tường'], ['nợp mái', 'lợp mái'],
]);
thu('Từ địa phương', [
  ['làm cho tui căn nhà một trệt hai lầu ngang năm mét dài hai chục mét', 'làm nhà 3 tầng ngang 5 dài 20'],
  ['mần cho anh cấy nhà hai tầng rộng bốn mét rưỡi sâu mười sáu mét', 'làm nhà 2 tầng rộng 4.5 sâu 16'],
  ['xem mặt bằng lầu 2', 'xem mặt bằng tầng 3'], ['xuống trệt', 'xuống tầng 1'], ['trổ thêm 2 cửa kiếng', 'thêm cửa kính', 'thêm cửa kính'],
  ['coi ba chiều', 'xem 3d'], ['xoay sang tay mặt ba mươi độ', 'xoay sang phải 30 độ'], ['nhà ba lầu ngang sáu mét dài mười tám mét', 'nhà 4 tầng ngang 6 dài 18'],
  ['khi mô xong', 'khi nào xong'], ['dự toán nhiêu tiền', 'dự toán bao nhiêu tiền'], ['xem tầng ni', 'xem tầng này'],
]);
thu('Số và đơn vị', [
  ['tường không không mười không', 'tường 0 0 10 0'], ['tường dày hai trăm hai', 'tường dày 220'], ['tường dày hai trăm hai mươi', 'tường dày 220'],
  ['cửa đi rộng chín mươi phân', 'cửa đi rộng 0.9'], ['thêm cửa sổ rộng 8 tấc', 'thêm cửa sổ rộng 0.8'], ['cửa đi 1m2', 'cửa đi 1.2'],
  ['thêm tầng cao ba phẩy sáu', 'thêm tầng cao 3.6'], ['thêm hai cửa sổ rộng mét hai', 'thêm cửa sổ rộng 1.2', 'thêm cửa sổ rộng 1.2'],
  ['vẽ nhà bốn mét hai nhân mười sáu mét rưỡi', 'vẽ nhà 4.2 x 16.5'], ['vẽ nhà 60 mét nhân 30 mét', 'vẽ nhà 60m x 30'],
  ['nhìn từ phía sau', 'nhìn từ phía sau'], ['mẫu sân bay hai nhánh', 'mẫu sân bay hai nhánh'], ['gia chủ sinh năm một chín chín mươi', 'gia chủ sinh năm 1990'],
  ['vẽ nhà hai mươi lăm nhân hăm mốt', 'vẽ nhà 25 x 21'],
]);
test('Đọc thông số cả ngôi nhà', () => {
  const doc = s => { const p = NH.nha(NH.hieu(s).b[0]); return p && [p.n, p.W, p.D, p.roof]; };
  assert.deepEqual(doc('vẽ nhà 3 tầng 5x20 mái thái'), [3, 5, 20, 'dot']);
  assert.deepEqual(doc('nhà đúc 3 tấm ngang 4 mét 2 dài 15 mét'), [3, 4.2, 15, 'bang']);
  assert.deepEqual(doc('biệt thự hai tầng'), [2, 12, 14, 'bang']);
  for (const s of ['vẽ nhà 12 x 9', 'mẫu nhà phố 3 tầng', 'sơn nhà tầng 2 màu kem', 'thêm tầng', 'xem nhà tầng 2', 'nhà có mấy tầng']) assert.equal(doc(s), null, s);
});
