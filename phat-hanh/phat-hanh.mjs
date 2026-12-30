// Hai bước của lần phát hành, xem HUONG_DAN.md:
//   node phat-hanh.mjs ban <phiên bản>                         ghi số phiên bản vào index.html
//   node phat-hanh.mjs bao <phiên bản> <tệp khóa> <điểm mới>...   ghi, ký phien-ban.json theo bộ cài đã đăng
// Khi thử (GitHub Actions): EXE=<bộ cài> TEP=<địa chỉ tải> RA=<nơi ghi> để không hỏi GitHub.
import { createHash, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const goc = join(dirname(fileURLToPath(import.meta.url)), '..');
const KHO = 'vuducthuanct39-coder/tuna-builder', TEN = 'Cai_dat_TUNA_BUILDER_ALL_IN_ONE.exe';
const [viec, ban, khoa, ...ghiChu] = process.argv.slice(2);
if (!/^\d{4}(\.\d+){3}$/.test(ban ?? '')) throw new Error('Số phiên bản phải có dạng năm.tháng.ngày.lần, ví dụ 2026.12.30.1');

if (viec === 'ban') {
  const f = join(goc, 'index.html'), s = readFileSync(f, 'utf8'), mau = /const PBM_BAN='([\d.]+)';/g, cu = [...s.matchAll(mau)];
  if (cu.length !== 1) throw new Error('Không thấy đúng một chỗ PBM_BAN trong index.html');
  const so = x => x.split('.').reduce((t, v) => t * 10000 + +v, 0);
  if (so(ban) <= so(cu[0][1])) throw new Error(`Phiên bản ${ban} phải mới hơn bản đang có ${cu[0][1]}`);
  writeFileSync(f, s.replace(mau, () => `const PBM_BAN='${ban}';`));
} else if (viec === 'bao') {
  if (!ghiChu.length) throw new Error('Thiếu điểm mới để báo cho người dùng');
  const k = createPrivateKey(readFileSync(khoa));
  // Khóa phải khớp khóa công khai trong phần mềm, không thì máy khách từ chối bản này.
  const cong = createPublicKey(k).export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64');
  if (!process.env.EXE && !readFileSync(join(goc, 'ban-cai-windows/capnhat.go'), 'utf8').includes(`"${cong}"`)) throw new Error('Khóa ký không khớp khoaKy trong capnhat.go');
  let win;
  if (process.env.EXE) {
    const d = readFileSync(process.env.EXE);
    win = { ban, tep: process.env.TEP, co: d.length, sha256: createHash('sha256').update(d).digest('hex') };
  } else {
    if (!readFileSync(join(goc, 'index.html'), 'utf8').includes(`const PBM_BAN='${ban}';`)) throw new Error(`index.html chưa phải bản ${ban}`);
    const r = JSON.parse(execFileSync('gh', ['api', `repos/${KHO}/releases/tags/v${ban}`], { encoding: 'utf8' }));
    const a = r.assets.find(x => x.name === TEN && x.state === 'uploaded');
    if (!a || !/^sha256:[0-9a-f]{64}$/.test(a.digest)) throw new Error('Bộ cài chưa đăng xong');
    win = { ban, tep: a.browser_download_url, co: a.size, sha256: a.digest.slice(7) };
  }
  win.ky = sign(null, Buffer.from(`tuna-builder-cap-nhat\n${win.ban}\n${win.tep}\n${win.co}\n${win.sha256}`), k).toString('base64');
  const ngay = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); // giờ Việt Nam
  writeFileSync(process.env.RA ?? join(goc, 'phien-ban.json'), JSON.stringify({ ban, ngay, ghiChu, win }, null, 1) + '\n');
} else throw new Error('Việc phải là "ban" hoặc "bao"');
