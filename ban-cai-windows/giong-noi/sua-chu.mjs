// Sửa chữ sau khi nhận dạng: đổi tên tệp đọc theo chữ cái về chữ viết, và đưa câu nghe hơi lệch
// về câu lệnh gần âm nhất trong tu-vung.txt. Câu không gần câu lệnh nào thì giữ nguyên.

const VIET_TAT = [
  [/\b(p|pi|pê|bi|bê) ?(d|đi|đê|di) ?(f|ép|ếp|ét)\b/g, 'pdf'],
  [/\b(d|đi|đê|di|đời) ?(x|ích|ít|ịch|ếch|ách) ?(f|ép|ếp|ét|xép)\b/g, 'dxf'],
  [/\b(i|ai|y) ?(f|ép|ếp) ?(c|xê|xi|cê|si|sê)\b/g, 'ifc'],
  [/\b(3|ba|bà|bò|bả) (d|đê|đề|đi|đì|dê|di|đ)\b(?! từ| qua| theo| tới| đến)/g, 'ba chiều'],
  [/\b(ếch|éc|ách|ích|ét|ếc|e|x) ?(xeo|xen|xheo|cel|sen|xêu|seo|xel|xèo|xèn|xo)\b/g, 'excel'],
  [/\b(công|con|côn) ?(ten|tên|tây) ?(nơ|nờ|nha|na)\b/g, 'container'],
  [/\b(vi|vê|vy) ?(đi|đê|di) ?(ô|o|ồ)\b/g, 'video'],
  [/\b(phai|phay|fai|phải|fi|file|phi|phát) (cát|cắt|cad|các|cả)\b/g, 'file cad'],
];
const SO = new Set('không một mốt hai ba bốn tư năm lăm nhăm sáu bảy bẩy tám chín mười mươi trăm nghìn ngàn linh lẻ phẩy rưỡi âm'.split(' '));

// Tách âm tiết thành phụ âm đầu, vần, thanh. Các cặp hay nói lẫn theo vùng miền thì coi như một.
const DAU = [['ngh', 'ng'], ['ng', 'ng'], ['gh', 'g'], ['gi', 'd'], ['kh', 'kh'], ['ph', 'ph'], ['th', 'th'], ['tr', 'ch'], ['ch', 'ch'], ['nh', 'nh'], ['qu', 'qu'], ['f', 'ph'], ['c', 'k'], ['k', 'k'], ['q', 'k'], ['r', 'd'], ['d', 'd'], ['s', 'x'], ['x', 'x']];
const GAN = { k: 'g kh t', g: 'k', kh: 'k h', h: 'kh ph', ph: 'h', t: 'th đ k ch', th: 't x', x: 'th ch', ch: 't x', l: 'n', n: 'l nh m', nh: 'n d', m: 'n b', b: 'm v p', p: 'b', v: 'd b', d: 'v nh', đ: 't l d', ng: 'nh', qu: 'k h' };
const tach = new Map();
function amTiet(tu) {
  if (tach.has(tu)) return tach.get(tu);
  const khong = tu.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, ''), thanh = tu.normalize('NFD').match(/[\u0300\u0301\u0303\u0309\u0323]/)?.[0] ?? '';
  const s = khong.normalize('NFC');
  let dau = /^[bdđghklmnpqrstvxcf]/.test(s) ? s[0] : '', van = s.slice(dau.length);
  for (const [chu, am] of DAU) if (s.startsWith(chu) && s.length > chu.length) { dau = am; van = s.slice(chu.length); break; }
  const r = { dau, van, thanh, tho: van.normalize('NFD').replace(/[\u0300-\u036f]/g, '') };
  tach.set(tu, r);
  return r;
}
const cuoi = v => v.match(/(ng|nh|ch|[cmnpt])$/)?.[0];
// Bỏ âm cuối, chỉ còn nguyên âm chính: ang, an, ai, ay -> a.
const nhan = v => v.replace(/(ng|nh|ch|[cmnpt])$/, '').replace(/(?<=[aeiouy])[iyuo]$/, '');
function lechTu(a, b) {
  if (a === b) return 0;
  if (a === '#' || b === '#') return 1.2;
  const x = amTiet(a), y = amTiet(b);
  let d = x.thanh === y.thanh ? 0 : 0.12;
  if (x.dau !== y.dau) d += (GAN[x.dau] ?? '').split(' ').includes(y.dau) ? 0.25 : 0.5;
  if (x.van !== y.van) {
    if (x.tho === y.tho) d += 0.12;
    else { // cùng nguyên âm khác âm cuối, hoặc ngược lại, thì gần hơn khác hẳn
      const na = nhan(x.tho), nb = nhan(y.tho);
      d += na === nb ? 0.22 : cuoi(x.tho) && cuoi(x.tho) === cuoi(y.tho) ? 0.38 : 0.55;
    }
  }
  return Math.min(d, 1);
}
// a: câu nghe được, b: câu lệnh mẫu. Bỏ bớt chữ đã nghe, hay đổi một chữ quen (lưu, mở, thêm, xóa...)
// thành chữ khác hẳn thì phạt nặng, vì dễ làm sai ý.
function lechCau(a, b, quen) {
  const BO = 2, THEM = 1, doi = (x, y) => { const d = lechTu(x, y); return d >= 0.5 && quen.has(x) ? BO : d; };
  let t = Array.from({ length: b.length + 1 }, (_, j) => j * THEM);
  for (let i = 1; i <= a.length; i++) {
    const m = [i * BO];
    for (let j = 1; j <= b.length; j++) m[j] = Math.min(t[j] + BO, m[j - 1] + THEM, t[j - 1] + doi(a[i - 1], b[j - 1]));
    t = m;
  }
  return t[b.length];
}
// Gom mỗi cụm số thành một dấu #, giữ lại chữ để điền trả.
function gomSo(tu) {
  const ra = [], so = [];
  for (const t of tu) {
    if (!SO.has(t) && !/^\d/.test(t)) ra.push(t);
    else if (ra.at(-1) === '#') so[so.length - 1] += ' ' + t;
    else { ra.push('#'); so.push(t); }
  }
  return { ra, so };
}

// Mỗi dòng của tu-vung.txt: câu nghe, hoặc "câu nghe = câu viết ra".
export function docTuVung(chu) {
  const sach = s => s.trim().toLowerCase().normalize('NFC').split(/\s+/);
  return chu.split('\n').filter(s => s.trim() && !/^#( |$)/.test(s.trim())).map(d => {
    const [nghe, viet] = d.split('=').map(sach);
    return { tu: gomSo(nghe.join(' ').replace(/# #( #)*/g, '#').split(' ')).ra, viet };
  });
}

export const vietTat = s => VIET_TAT.reduce((a, [m, moi]) => a.replace(thayBien(m), moi), s);
// \b của JavaScript không hiểu chữ có dấu, nên đổi sang biên theo khoảng trắng.
const nhoBien = new Map();
function thayBien(m) {
  if (!nhoBien.has(m)) nhoBien.set(m, new RegExp(m.source.replace(/^\\b/, '(?<!\\S)').replace(/\\b(?=\(\?!|$)/, '(?!\\S)'), 'g'));
  return nhoBien.get(m);
}

export function suaChu(chu, tuVung, nguong = 0.26) {
  const tho = chu.normalize('NFC').trim(), gon = vietTat(tho);
  return ganNhat(tho, tuVung, nguong) ?? (gon === tho ? null : ganNhat(gon, tuVung, nguong)) ?? gon;
}
function ganNhat(tho, tuVung, nguong) {
  const { ra, so } = gomSo(tho.split(/\s+/));
  if (!nhoQuen.has(tuVung)) nhoQuen.set(tuVung, new Set(tuVung.filter(c => !c.viet).flatMap(c => c.tu)));
  const quen = nhoQuen.get(tuVung);
  let nhat = null, d1 = Infinity, d2 = Infinity;
  for (const c of tuVung) {
    if (Math.abs(c.tu.length - ra.length) > 2) continue;
    const d = lechCau(ra, c.tu, quen) / Math.max(ra.length, c.tu.length);
    if (d < d1) { if (nhat && kq(nhat) !== kq(c)) d2 = d1; d1 = d; nhat = c; } else if (d < d2 && kq(nhat) !== kq(c)) d2 = d;
  }
  if (nhat && d1 <= nguong && d2 - d1 >= 0.03 && nhat.tu.filter(t => t === '#').length === so.length) {
    if (nhat.viet) return kq(nhat);
    let i = 0;
    return vietTat(nhat.tu.map(t => t === '#' ? so[i++] : t).join(' '));
  }
  return null;
}
const kq = c => (c.viet ?? c.tu).join(' ');
const nhoQuen = new WeakMap(); // các chữ có trong từ vựng
