// Đóng gói đơn giá, định mức: kiểm tra goi/*.json, ghi danh-muc.json (phần mềm đọc tệp này) và tùy chọn nhúng vào index.html.
//   node du-lieu/dong-goi.mjs           sau khi thêm gói mới
//   node du-lieu/dong-goi.mjs --nhung   thêm bước nhúng mọi gói vào index.html (bản không cần mạng), chạy trước khi dựng bộ cài
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const day = dirname(fileURLToPath(import.meta.url)), dm = join(day, 'danh-muc.json'), html = join(day, '..', 'index.html');
const cu = existsSync(dm) ? JSON.parse(readFileSync(dm, 'utf8')) : { goi: [], thuHoi: {} };
let trang = readFileSync(html, 'utf8');

// Dùng đúng hàm kiểm tra của phần mềm để gói đã qua bước này thì máy khách nhận được.
const lay = (dau, cuoi) => { const i = trang.indexOf(dau), j = trang.indexOf(cuoi, i); if (i < 0 || j < 0) throw new Error('Không thấy trong index.html: ' + dau); return trang.slice(i, j); };
const kiem = new Function(`const VTD=${JSON.stringify([6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 32])},fmt=String;
${lay("const VTL=[['xm'", 'const VTG=')}${lay('function gtDoc(', 'const cbKey=')}${lay('const dlSo=', 'function dlGoi()')}return dlKiem;`)();

const goi = [];
for (const f of readdirSync(join(day, 'goi')).filter(f => f.endsWith('.json')).sort()) {
  const u = readFileSync(join(day, 'goi', f)), p = JSON.parse(u), bam = createHash('sha256').update(u).digest('hex'), truoc = cu.goi.find(g => g.id === p.id), loi = kiem(p);
  if (f !== p.id + '.json') throw new Error(`${f}: tên tệp phải trùng mã gói ${p.id}`);
  if (loi) throw new Error(`${f}: ${loi}`);
  if (truoc && truoc.bam !== bam && !process.argv.includes('--chua-phat-hanh')) throw new Error(`${f}: gói đã phát hành thì không sửa nội dung. Tạo gói mới, ghi mã gói sai vào "thuHoi" của danh-muc.json`);
  goi.push({ id: p.id, loai: p.loai, ten: p.ten, vb: p.vb, ngay: p.ngay, hl: p.hl || '', tep: 'goi/' + f, dai: u.length, bam });
}
for (const g of cu.goi) if (!goi.some(x => x.id === g.id)) throw new Error('Thiếu gói đã phát hành: ' + g.id);
writeFileSync(dm, JSON.stringify({ v: 1, goi, thuHoi: cu.thuHoi || {} }, null, 1) + '\n');
console.log(goi.length + ' gói:', goi.map(g => g.id).join(', '));

if (process.argv.includes('--nhung')) {
  const a = '<script type="application/json" id="dlgoc">', b = '</script><!--dl-->', i = trang.indexOf(a), j = trang.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error('index.html chưa có chỗ nhúng dlgoc');
  const bo = Object.keys(cu.thuHoi || {}), t = JSON.stringify({ v: 1, goi: goi.filter(g => !bo.includes(g.id)).map(g => JSON.parse(readFileSync(join(day, g.tep), 'utf8'))) }).replace(/</g, '\\u003c');
  writeFileSync(html, trang.slice(0, i + a.length) + t + trang.slice(j));
  console.log('Đã nhúng vào index.html, ' + t.length + ' ký tự');
}
