/**
 * TUNA BUILDER ALL IN ONE – MÁY CHỦ KHO DỮ LIỆU TRÊN GOOGLE DRIVE CỦA CHỦ PHẦN MỀM
 *
 * Bản web (GitHub Pages) và bản cài đặt gửi dự án về đây; máy chủ chạy bằng tài khoản Google
 * của chủ phần mềm nên mọi dữ liệu nằm trên Google Drive của chủ.
 * Bố cục: <Kho>/<tài khoản>/<tên dự án>/<yyyyMMdd-HHmmss>.json
 * Người dùng chỉ đọc, ghi thư mục của mình; chủ kho xem được dự án của mọi người.
 * Mật khẩu không gửi lên đây: phần mềm gửi khóa dẫn xuất (PBKDF2), máy chủ chỉ giữ giá trị băm của khóa.
 *
 * Cài đặt: xem HUONG_DAN.md cùng thư mục.
 */
const ROOT_ID = '1qOHyguPT8hFtnR8IxbfG2SPfbglwYhgW'; // thư mục "TUNA BUILDER ALL IN ONE - Kho du lieu"
const GIU = 30;        // số phiên bản giữ lại cho mỗi dự án
const MAX_MB = 25;     // dung lượng tối đa một lần lưu
const MAX_DA = 100;    // số dự án tối đa của một tài khoản
const MAX_ND = 300;    // số tài khoản tối đa trên kho
const TZ = 'Asia/Ho_Chi_Minh';

/** Chạy hàm này một lần trong trình soạn thảo (nút Chạy) để cấp quyền và lấy MÃ KHO. */
function caiDat() {
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('MA_KHO');
  if (!k) { k = Utilities.getUuid().replace(/-/g, '').slice(0, 16).toUpperCase(); p.setProperty('MA_KHO', k); }
  const r = goc();
  heThong();
  Logger.log('Thư mục kho: ' + r.getName() + '  ' + r.getUrl());
  Logger.log('MÃ KHO (giữ kín, nhập một lần trong phần mềm để nhận quyền chủ kho): ' + k);
}

/** Đổi mã kho khi nghi bị lộ (tài khoản chủ kho đã nhận quyền vẫn giữ nguyên). */
function doiMaKho() {
  PropertiesService.getScriptProperties().deleteProperty('MA_KHO');
  caiDat();
}

function goc() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('ROOT_ID') || ROOT_ID;
  try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {}
  const f = DriveApp.createFolder('TUNA BUILDER ALL IN ONE - Kho du lieu');
  p.setProperty('ROOT_ID', f.getId());
  return f;
}
function conNeu(cha, ten) { const it = cha.getFoldersByName(ten); while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; } return null; }
function con(cha, ten) { return conNeu(cha, ten) || cha.createFolder(ten); }
function heThong() { return con(goc(), '_he_thong'); }
function docND() {
  const it = heThong().getFilesByName('tai_khoan.json');
  if (!it.hasNext()) return {};
  try { return JSON.parse(it.next().getBlob().getDataAsString('UTF-8')); } catch (e) { return {}; }
}
function ghiND(m) {
  const h = heThong(), it = h.getFilesByName('tai_khoan.json'), s = JSON.stringify(m);
  if (it.hasNext()) it.next().setContent(s); else h.createFile('tai_khoan.json', s, 'application/json');
}
function bam(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ((b + 256) % 256).toString(16).padStart(2, '0'); }).join('');
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ID(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40); }
function TEN(s) { return String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Du an'; }
function lay(q) { return String(q || '').trim(); }
function bayGio() { return new Date().toISOString(); }

function doGet() { return out({ ok: true, app: 'TUNA BUILDER ALL IN ONE - kho Google Drive', v: 1 }); }

function doPost(e) {
  let r;
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    r = xuLy(JSON.parse(e.postData.contents));
  } catch (x) {
    r = { ok: false, loi: String((x && x.message) || x) };
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
  return out(r);
}

function xuLy(q) {
  const op = q.op, u = ID(q.u);
  if (!u || u.charAt(0) === '_') throw 'Tên tài khoản không hợp lệ';
  if (!/^[0-9a-f]{64}$/.test(q.key || '')) throw 'Thiếu khóa kết nối kho. Đăng xuất rồi đăng nhập lại phần mềm một lần.';
  const P = PropertiesService.getScriptProperties(), N = docND();
  const duyetTruoc = P.getProperty('DUYET_TRUOC') === '1';
  let a = N[u];

  if (op === 'dangky') {
    if (a) {
      if (bam(a.s + q.key) !== a.h) throw 'Tài khoản này đã có trên kho với mật khẩu khác. Nhờ chủ phần mềm xóa tài khoản kho để kết nối lại.';
    } else {
      if (Object.keys(N).length >= MAX_ND) throw 'Kho đã đủ số tài khoản';
      const s = Utilities.getUuid();
      a = N[u] = { ten: lay(q.ten).slice(0, 60) || u, s: s, h: bam(s + q.key), vt: duyetTruoc ? 'cho' : 'nd', tao: bayGio() };
    }
    if (q.maKho) {
      if (lay(q.maKho).toUpperCase() !== P.getProperty('MA_KHO')) { Utilities.sleep(800); throw 'Mã kho không đúng'; }
      a.vt = 'chu';
    }
    a.cuoi = bayGio();
    ghiND(N);
    return { ok: true, vt: a.vt, duyetTruoc: duyetTruoc };
  }

  if (!a || bam(a.s + q.key) !== a.h) throw 'Chưa kết nối kho hoặc mật khẩu đã đổi. Bấm Kết nối kho trong mục Kho Drive.';
  if (a.vt === 'khoa') throw 'Tài khoản đã bị chủ phần mềm khóa trên kho';
  const chu = a.vt === 'chu';
  const ai = chu && q.of && q.of !== '*' ? ID(q.of) : u;

  switch (op) {
    case 'luu': {
      if (a.vt === 'cho') throw 'Tài khoản đang chờ chủ phần mềm duyệt trên kho';
      const d = String(q.data || '');
      if (!d) throw 'Không có dữ liệu';
      if (d.length > MAX_MB * 1048576) throw 'Dự án lớn hơn ' + MAX_MB + ' MB';
      const fu = con(goc(), u), ten = TEN(q.p);
      let fp = conNeu(fu, ten);
      if (!fp) {
        let n = 0; const it = fu.getFolders(); while (it.hasNext()) { it.next(); n++; }
        if (n >= MAX_DA) throw 'Tài khoản đã có đủ ' + MAX_DA + ' dự án trên kho';
        fp = fu.createFolder(ten);
      }
      const ts = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmmss');
      const f = fp.createFile(ts + '.json', d, 'application/json');
      if (q.ghi) f.setDescription(String(q.ghi).slice(0, 300));
      const L = []; const it = fp.getFiles(); while (it.hasNext()) L.push(it.next());
      L.sort(function (x, y) { return x.getName() < y.getName() ? 1 : -1; });
      L.slice(GIU).forEach(function (x) { x.setTrashed(true); });
      a.cuoi = bayGio(); ghiND(N);
      return { ok: true, id: f.getId(), ts: ts, size: d.length };
    }
    case 'ds': {
      const R = [], g = goc(), ds = [];
      if (chu && q.of === '*') { const it = g.getFolders(); while (it.hasNext()) { const f = it.next(); if (f.getName().charAt(0) !== '_') ds.push(f); } }
      else { const f = conNeu(g, ai); if (f) ds.push(f); }
      ds.forEach(function (fu) {
        const x = fu.getName(), it = fu.getFolders();
        while (it.hasNext()) {
          const fp = it.next(); let n = 0, last = '';
          const fi = fp.getFiles();
          while (fi.hasNext()) { const nm = fi.next().getName(); if (!/\.json$/.test(nm)) continue; n++; if (nm > last) last = nm; }
          if (n) R.push({ u: x, ten: N[x] ? N[x].ten : x, p: fp.getName(), n: n, last: last.replace('.json', '') });
        }
      });
      return { ok: true, ds: R };
    }
    case 'pb': {
      const fu = conNeu(goc(), ai), fp = fu && conNeu(fu, TEN(q.p));
      if (!fp) return { ok: true, ds: [] };
      const R = [], it = fp.getFiles();
      while (it.hasNext()) { const f = it.next(); if (/\.json$/.test(f.getName())) R.push({ id: f.getId(), ts: f.getName().replace('.json', ''), size: f.getSize(), ghi: f.getDescription() || '' }); }
      R.sort(function (x, y) { return x.ts < y.ts ? 1 : -1; });
      return { ok: true, ds: R };
    }
    case 'mo': {
      const f = DriveApp.getFileById(String(q.id));
      const fp = f.getParents().next(), fu = fp.getParents().next(), g = fu.getParents().next();
      if (g.getId() !== goc().getId() || (!chu && fu.getName() !== u)) throw 'Không có quyền mở tệp này';
      return { ok: true, data: f.getBlob().getDataAsString('UTF-8'), u: fu.getName(), p: fp.getName(), ts: f.getName().replace('.json', '') };
    }
    case 'nd': {
      if (!chu) throw 'Chỉ chủ phần mềm xem được danh sách';
      return { ok: true, duyetTruoc: duyetTruoc, url: goc().getUrl(),
        ds: Object.keys(N).map(function (k) { return { id: k, ten: N[k].ten, vt: N[k].vt, tao: N[k].tao, cuoi: N[k].cuoi }; }) };
    }
    case 'vt': {
      if (!chu) throw 'Chỉ chủ phần mềm đổi được quyền';
      const t = ID(q.of);
      if (!N[t]) throw 'Không có tài khoản này trên kho';
      if (t === u) throw 'Không tự đổi quyền của chính mình';
      if (q.vt === 'xoa') delete N[t];
      else if (['nd', 'cho', 'khoa'].indexOf(q.vt) >= 0) N[t].vt = q.vt;
      else throw 'Quyền không hợp lệ';
      ghiND(N);
      return { ok: true };
    }
    case 'duyettruoc': {
      if (!chu) throw 'Chỉ chủ phần mềm';
      P.setProperty('DUYET_TRUOC', q.bat ? '1' : '0');
      return { ok: true };
    }
  }
  throw 'Lệnh không hợp lệ';
}
