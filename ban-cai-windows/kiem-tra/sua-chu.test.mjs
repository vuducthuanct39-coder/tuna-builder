// node --test kiem-tra/sua-chu.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { docTuVung, suaChu } from '../giong-noi/sua-chu.mjs';
const tv = docTuVung(readFileSync(new URL('../giong-noi/tu-vung.txt', import.meta.url), 'utf8'));
const thu = (ten, ds) => test(ten, () => { for (const [nghe, ra] of ds) assert.equal(suaChu(nghe, tv), ra); });

thu('Câu nghe hơi lệch về đúng câu lệnh, giữ nguyên số', [
  ['dãy nhà mười hai nhân chín', 'vẽ nhà mười hai nhân chín'],
  ['rừng xoay', 'dừng xoay'],
  ['tạo lưới chụp', 'tạo lưới trục'],
  ['tự chọn tiếp diện', 'tự chọn tiết diện'],
  ['xoay xăng phải ba mươi độ', 'xoay sang phải ba mươi độ'],
]);
thu('Tên tệp đọc theo chữ cái', [
  ['xuất pi đi ép', 'xuất pdf'],
  ['xuất bản vẽ pê đê ép', 'xuất bản vẽ pdf'],
  ['suốt đi ép', 'xuất dxf'],
  ['suốt ifc', 'xuất ifc'],
  ['xem ba đê', 'xem ba chiều'],
]);
thu('Không bỏ bớt chữ đã nghe, không gò câu khác về lệnh', [
  ['mẫu nhà vườn một tầng', 'mẫu nhà vườn một tầng'],
  ['mẫu nhà phố ba tầng', 'mẫu nhà phố ba tầng'],
  ['dựng mẫu', 'dựng mẫu'],
  ['lưu bản vẽ lên máy chủ', 'lưu bản vẽ lên máy chủ'],
  ['xóa tầng ba', 'xóa tầng ba'],
  ['thêm tầng ba', 'thêm tầng ba'],
  ['xem mặt bằng tầng hai', 'xem mặt bằng tầng hai'],
  ['giá xi măng tháng này ở hà nội là bao nhiêu', 'giá xi măng tháng này ở hà nội là bao nhiêu'],
  ['', ''],
]);
test('Không câu gợi ý nào tự đổi thành câu khác', () => {
  for (const c of tv) if (!c.viet) { const s = c.tu.map(t => t === '#' ? 'ba' : t).join(' '); assert.equal(suaChu(s, tv), s); }
});
