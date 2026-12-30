// Thử nâng bản cũ đã cài lên bản mới, qua cổng gỡ lỗi của WebView2.
// Cách dùng: node thu-cap-nhat.mjs <bam|xong> <thư mục chứa phien-ban.json, moi.exe> <thư mục ảnh>
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright-core');

const [buoc, noi, anh] = process.argv.slice(2);
const cho = ms => new Promise(r => setTimeout(r, ms));
async function trang() {
  for (let i = 0; i < 90; i++) {
    const b = await chromium.connectOverCDP('http://127.0.0.1:9222', { noDefaults: true }).catch(() => null);
    const p = b?.contexts()[0]?.pages().find(x => /wails\.localhost/.test(x.url()));
    if (p) return [b, p];
    await b?.close().catch(() => {}); await cho(1000);
  }
  throw new Error('HỎNG Phần mềm không mở lên');
}
const [b, p] = await trang();
p.setDefaultTimeout(60000);
await p.waitForSelector('#login:not(.off) #luser');
if (buoc === 'bam') {
  const may = createServer((q, r) => { const f = join(noi, q.url === '/moi.exe' ? 'moi.exe' : 'phien-ban.json'); r.setHeader('Content-Length', statSync(f).size); createReadStream(f).pipe(r); }).listen(8123, '127.0.0.1');
  await p.evaluate(() => { localStorage.setItem('tuna-pbm-nguon', 'http://127.0.0.1:8123/phien-ban.json'); localStorage.setItem('thu-giu', 'còn'); });
  await p.reload();
  await p.waitForSelector('#pbm [data-pbm="cap"]');
  console.log('ĐẠT  Báo có bản mới:', await p.textContent('#pbm p'));
  await p.screenshot({ path: join(anh, 'cap-nhat-1.png') });
  await p.click('#pbm [data-pbm="cap"]');
  await p.waitForSelector('#pbm [data-pbm="cai"]', { timeout: 120000 });
  console.log('ĐẠT  Tải xong, kiểm chữ ký đúng');
  await p.screenshot({ path: join(anh, 'cap-nhat-2.png') });
  await p.click('#pbm [data-pbm="cai"]').catch(() => {}); // trang đóng ngay sau khi bấm
  await cho(3000); may.close(); may.closeAllConnections();
} else {
  const r = await p.evaluate(async () => ({ t: await window.go.main.Khung.KiemTraBanMoi('http://127.0.0.1:1/').catch(e => String(e)), giu: localStorage.getItem('thu-giu') }));
  console.log(r.giu === 'còn' ? 'ĐẠT  Dữ liệu trên máy còn nguyên' : 'HỎNG Mất dữ liệu trên máy', '| mất mạng trả lời:', r.t);
  await p.screenshot({ path: join(anh, 'cap-nhat-3.png') });
  if (r.giu !== 'còn') process.exitCode = 1;
}
await b.close().catch(() => {});
process.exit();
