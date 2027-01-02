// Thử phần mềm đã cài khi máy không có mạng, qua cổng gỡ lỗi của WebView2.
// Cách dùng: node thu.mjs <lan1|lan2> <thư mục tải về> <thư mục ảnh>
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright-core');

const [lan, taiVe, anh] = process.argv.slice(2);
const cho = ms => new Promise(r => setTimeout(r, ms));
let hong = 0;
const kt = (ten, dung, them = '') => { console.log(`${dung ? 'ĐẠT ' : 'HỎNG'} ${ten} ${them}`); if (!dung) hong++; };

let b;
for (let i = 0; i < 60 && !b; i++) { try { b = await chromium.connectOverCDP('http://127.0.0.1:9222', { noDefaults: true }); } catch { await cho(1000); } }
if (!b) throw new Error('Phần mềm không mở lên sau 60 giây');
const ctx = b.contexts()[0];
let p;
for (let i = 0; i < 60 && !p; i++) { p = ctx.pages().find(x => /wails\.localhost/.test(x.url())); if (!p) await cho(1000); }
if (!p) throw new Error('Không thấy trang phần mềm, chỉ có: ' + JSON.stringify(ctx.pages().map(x => x.url())));
p.setDefaultTimeout(60000);
const loi = [];
p.on('pageerror', e => loi.push(e.message));
const ngoai = new Set();
p.on('request', r => { if (/^https?:/.test(r.url()) && !/\/\/wails\.localhost/.test(r.url())) ngoai.add(r.url()); });
const chup = ten => p.screenshot({ path: join(anh, ten + '.png') }).catch(e => console.log('không chụp được', ten, e.message));

// Tài khoản giả đã "đăng nhập lần trước" trên máy này, để thử đường đăng nhập khi mất mạng.
if (lan === 'lan1') {
  await p.waitForSelector('#luser', { state: 'attached' });
  await p.evaluate(async () => {
    const e = s => new TextEncoder().encode(s), hex = x => [...new Uint8Array(x)].map(v => v.toString(16).padStart(2, '0')).join('');
    const pbk = async (mk, muoi) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: e(muoi), iterations: 150000, hash: 'SHA-256' },
      await crypto.subtle.importKey('raw', e(mk), 'PBKDF2', false, ['deriveBits']), 256));
    const s = 'muoi-thu';
    localStorage.setItem('tuna-srv-off:thu', JSON.stringify({ at: Date.now(), s, h: await pbk(await pbk('matkhau1', 'tuna-srv|thu'), s),
      a: { id: 'thu', user: 'thu', name: 'Máy thử', role: 'owner', exp: '0', srv: true } }));
  });
}
// Lần 1 phải tải lại để nhận tài khoản giả. Các lần sau giữ nguyên trang như khi người dùng tự mở.
if (lan === 'lan1') await p.reload();
await p.waitForSelector('#login:not(.off) #luser').catch(async e => {
  const tt = await Promise.race([cho(10000).then(() => 'trang không trả lời'), p.evaluate(() => ({ url: location.href, tai: document.readyState, dai: document.documentElement.outerHTML.length,
    login: document.getElementById('login')?.className, nen: document.hidden, rong: [innerWidth, innerHeight], phien: { ...sessionStorage }, chu: document.body?.innerText.slice(0, 200) })).catch(x => x.message)]);
  console.log('HỎNG Hiện màn hình đăng nhập', JSON.stringify(tt), '| lỗi mã:', loi.join(' | ').slice(0, 800));
  await chup(lan + '-hong'); throw e;
});
kt('Mở phần mềm, hiện màn hình đăng nhập', true);
kt('Máy thật sự không có mạng', await p.evaluate(() => fetch('https://example.com/', { mode: 'no-cors' }).then(() => false, () => true)));
await p.evaluate(() => document.fonts.ready);
const chu = await p.evaluate(async () => { await Promise.all(['600 16px Inter', '700 16px "Inter Tight"'].map(f => document.fonts.load(f, 'Đường ống ở tầng ệ')));
  return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/["']/g, '')); });
kt('Phông chữ đóng gói sẵn', chu.includes('Inter') && chu.includes('Inter Tight'), [...new Set(chu)].join(', '));
await chup(lan + '-1-dang-nhap');

await p.fill('#luser', 'thu'); await p.fill('#lpass', 'matkhau1'); await p.click('#lgo');
await p.waitForSelector('#login.off', { state: 'attached' });
kt('Đăng nhập khi mất mạng', true);
const lenh = async s => { await p.fill('#cmd', s); await p.press('#cmd', 'Enter'); await cho(1500); };
const duAn = () => p.evaluate(() => Object.keys(localStorage).filter(k => k.endsWith(':thu') && !k.includes('srv')).map(k => localStorage[k]).filter(v => v.includes('"els"')).map(v => JSON.parse(v).els.length)[0] ?? 0);

if (lan === 'lan1') {
  const truoc = await duAn();
  await lenh('vẽ nhà 12 x 9'); await lenh('lưới cột 4 3 bước 4 4.5');
  const sau = await duAn();
  kt('Vẽ bằng lệnh, tự lưu trên máy', sau > truoc, `${truoc} -> ${sau} cấu kiện`);
  await cho(5000);
  const gl = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find(x => x.getContext('webgl2') || x.getContext('webgl')); return !!c && c.width > 100; });
  kt('Khung 3D chạy (WebGL)', gl);
  // Nền trơn nén PNG chỉ còn vài KB; có hình khối, cây, đường thì lớn hơn nhiều.
  const o3d = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find(x => x.getContext('webgl2') || x.getContext('webgl')); const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  const anh3d = (await p.screenshot({ clip: o3d })).length;
  kt('Khung 3D có hình', anh3d > 60000, anh3d + ' byte');
  await chup('lan1-2-mo-hinh');

  const taiXong = async (duoi, ten) => {
    for (let i = 0; i < 90; i++) {
      const f = readdirSync(taiVe).find(x => x.toLowerCase().endsWith(duoi));
      if (f && statSync(join(taiVe, f)).size > 0) { const d = readFileSync(join(taiVe, f)); kt(ten, true, `${f} ${d.length} byte`); return d; }
      await cho(1000);
    }
    kt(ten, false, 'chờ 90 giây không thấy tệp'); await chup('hong' + duoi); return Buffer.alloc(0);
  };
  await lenh('xuất pdf');
  kt('Tệp PDF hợp lệ', (await taiXong('.pdf', 'Xuất bản vẽ PDF')).subarray(0, 4).toString() === '%PDF');
  await lenh('xuất dxf');
  kt('Tệp DXF hợp lệ', (await taiXong('.dxf', 'Xuất CAD DXF')).includes('SECTION'));
  await lenh('lưu dự án');
  await taiXong('.json', 'Lưu tệp dự án');

  // Đọc lại chính tệp PDF vừa xuất: thử pdf.js nhúng sẵn.
  const pdf = readdirSync(taiVe).find(x => x.endsWith('.pdf'));
  if (pdf) {
    const dl = readFileSync(join(taiVe, pdf)).toString('base64');
    await p.evaluate(({ dl, ten }) => {
      const f = new File([Uint8Array.from(atob(dl), c => c.charCodeAt(0))], ten, { type: 'application/pdf' });
      const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('jsonIn'); i.files = dt.files; i.dispatchEvent(new Event('change'));
    }, { dl, ten: pdf });
    const mo = await p.waitForSelector('#iUnder', { timeout: 90000 }).then(() => true, () => false);
    kt('Đọc tệp PDF để làm ảnh nền', mo); await chup('lan1-3-doc-pdf');
  }
  if (process.platform === 'win32') {
    const so = ctx.pages().length;
    await p.evaluate(() => { const w = window.open('', '_blank'); w?.document.write('<h1>In thử</h1>'); });
    await cho(2000);
    kt('Mở được cửa sổ in', ctx.pages().length > so);
    // Đóng lại, vì cửa sổ in còn mở sẽ sống lâu hơn phần mềm và lần sau bị nhận nhầm là trang chính.
    for (const x of ctx.pages()) if (x !== p) await x.close();
  }
} else {
  const n = await duAn();
  const ghiSo = join(anh, 'so-cau-kien.txt'), truoc = existsSync(ghiSo) ? +readFileSync(ghiSo, 'utf8') : 1;
  kt('Mở lại phần mềm, còn đủ phần vẽ ngay trước khi đóng', n >= truoc, `${truoc} -> ${n} cấu kiện`);
  await cho(3000); await chup('lan2-2-mo-lai');
  // Micro giả phát cau-thu.wav ("vẽ nhà mười hai nhân chín", giọng đọc máy) để thử nghe trên máy khi mất mạng.
  if (lan === 'lan2') {
    await p.evaluate(() => { const c = document.getElementById('cmd'); window.__nghe = []; setInterval(() => { if (c.value && c.value !== window.__nghe.at(-1)) window.__nghe.push(c.value); }, 50); });
    const t = Date.now();
    await p.click('#micTop');
    let sau = n;
    while (Date.now() - t < 90000 && sau <= n) { await cho(300); sau = await duAn(); }
    const nghe = await p.evaluate(() => window.__nghe);
    kt('Ra lệnh bằng giọng nói khi không có mạng', sau > n && nghe.includes('vẽ nhà mười hai nhân chín'), `${((Date.now() - t) / 1000).toFixed(1)} s, nghe được: ${nghe.join(' > ')}, ${n} -> ${sau} cấu kiện, nút: ${await p.textContent('#micTxt')}`);
    await chup('lan2-3-giong-noi');
    await p.click('#micTop'); await cho(2500);
    kt('Tắt được micro', (await p.textContent('#micTxt')) === 'Giọng nói');
  }
  // Vẽ thêm rồi đóng ngay, lần mở sau phải còn.
  await lenh('vẽ phòng 3 x 3');
  writeFileSync(ghiSo, String(await duAn()));
}
// Mã máy lấy từ phần cứng: có thật và không đổi giữa các lần mở.
if (process.platform === 'win32') {
  const goc = await p.evaluate(() => window.go.main.Khung.MaMay());
  const tepMa = join(anh, 'ma-may.txt'), cu = existsSync(tepMa) ? readFileSync(tepMa, 'utf8') : goc;
  kt('Mã máy lấy từ phần cứng, không đổi khi mở lại', /^[0-9a-f-]{36}\|([0-9a-f]{32})?$/.test(goc) && goc === cu, goc.replace(/[0-9a-f]/g, (c, i) => i % 36 < 4 ? c : '*'));
  writeFileSync(tepMa, goc);
}
kt('Không có lỗi mã', loi.length === 0, loi.join(' | ').slice(0, 500));
// Chỉ máy chủ tài khoản được gọi ra ngoài, và phần mềm vẫn chạy khi không gọi được.
const la = [...ngoai].filter(u => !u.startsWith('https://103-72-98-15.sslip.io/') && !u.startsWith('https://example.com/'));
kt('Không tải gì từ trang ngoài', la.length === 0, la.join(' '));
console.log(existsSync(anh) ? 'Ảnh: ' + readdirSync(anh).join(', ') : '');
process.exit(hong ? 1 : 0);
