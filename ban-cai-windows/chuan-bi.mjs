// Tạo thư mục giaodien/ (nhúng vào .exe) từ index.html ở gốc kho mã:
// bỏ phần tải từ mạng, chèn mã của khung Windows. Dừng lại nếu trang còn tải gì từ mạng lúc mở.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const day = dirname(fileURLToPath(import.meta.url));
const ra = join(day, 'giaodien');
let html = readFileSync(join(day, '..', 'index.html'), 'utf8');

function thay(mau, moi, ten) {
  const n = [...html.matchAll(mau)].length;
  if (n !== 1) throw new Error(`Cần đúng 1 chỗ "${ten}" trong index.html, đang có ${n}`);
  html = html.replace(mau, () => moi);
}
thay(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n?/g, '', 'preconnect Google Fonts');
thay(/<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet">/g,
  '<link href="/phong-chu/phong-chu.css" rel="stylesheet">', 'Google Fonts');
thay(/<html lang="vi">\n<head>/g, '<html lang="vi">\n<head>\n<script src="/wails/ipc.js"></script><script src="/wails/runtime.js"></script><script src="/da-luu.js"></script><script src="/giong-noi/nghe-tai-may.js"></script><script src="/cau-noi.js"></script>', '<head>');

const conLai = html.match(/<(?:script|img|iframe)\b[^>]*\bsrc=["']?(?:https?:)?\/\/[^>]*>|<link\b(?=[^>]*\brel=["']?(?:stylesheet|preload|modulepreload|icon))[^>]*\bhref=["']?(?:https?:)?\/\/[^>]*>|@import\s+(?:url\()?["']?(?:https?:)?\/\/[^;]*/gi);
if (conLai) throw new Error('index.html còn tải từ mạng:\n' + conLai.map(s => s.slice(0, 200)).join('\n'));

rmSync(ra, { recursive: true, force: true });
mkdirSync(ra);
writeFileSync(join(ra, 'index.html'), html);
cpSync(join(day, 'cau-noi.js'), join(ra, 'cau-noi.js'));
cpSync(join(day, 'phong-chu'), join(ra, 'phong-chu'), { recursive: true });

// Phần nhận giọng nói trên máy: mã, bộ chạy mô hình (gói npm), mô hình (tai-mo-hinh.sh tải về).
const gn = join(ra, 'giong-noi'), goi = join(day, 'node_modules');
cpSync(join(day, 'giong-noi'), gn, { recursive: true });
mkdirSync(join(gn, 'ort'));
for (const t of ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) cpSync(join(goi, 'onnxruntime-web/dist', t), join(gn, 'ort', t));
cpSync(join(day, 'mo-hinh'), join(gn, 'mo-hinh'), { recursive: true });
cpSync(join(goi, '@ricky0123/vad-web/dist/silero_vad_v5.onnx'), join(gn, 'mo-hinh/do-tieng.onnx'));
