/* Cầu nối giữa phần mềm và khung cửa sổ Windows, chạy trước mã của phần mềm. */
(() => {
  // WebView2 chậm ghi localStorage xuống đĩa, đóng phần mềm ngay thì mất phần vừa làm. Vì vậy mỗi thay đổi
  // được giữ thêm trong tệp du-lieu.json (luu.go), mở lại thì chép vào trước khi phần mềm chạy.
  for (const [k, v] of Object.entries(window.__daLuu ?? {})) {
    if (v === null) localStorage.removeItem(k);
    else if (localStorage.getItem(k) !== v) try { localStorage.setItem(k, v); } catch (e) { console.error(e); }
  }
  delete window.__daLuu;
  let doi = {}, hen = 0;
  const ghi = () => {
    hen = 0;
    const d = doi, lam = window.go?.main?.Khung?.LuuDuLieu;
    if (!lam) { hen = setTimeout(ghi, 200); return; }
    doi = {};
    lam(d).catch(e => { console.error('Không ghi được dữ liệu:', e); doi = { ...d, ...doi }; hen ||= setTimeout(ghi, 3000); });
  };
  // Trước khi đóng để cập nhật: ghi hết xuống đĩa, không được thì báo lỗi.
  window.TunaLuuNgay = async () => { const d = doi; doi = {}; try { await window.go.main.Khung.LuuDuLieu(d); } catch (e) { doi = { ...d, ...doi }; throw e; } };
  const nho = (k, v) => { doi[k] = v; hen ||= setTimeout(ghi, 150); };
  const { setItem, removeItem, clear } = Storage.prototype;
  Storage.prototype.setItem = function (k, v) { setItem.call(this, k, v); if (this === localStorage) nho(String(k), String(v)); };
  Storage.prototype.removeItem = function (k) { removeItem.call(this, k); if (this === localStorage) nho(String(k), null); };
  Storage.prototype.clear = function () { if (this === localStorage) for (const k of Object.keys(this)) nho(k, null); clear.call(this); };

  // Khung Windows không có dịch vụ nhận giọng nói của trình duyệt: phần mềm tự nghe ngay trên máy.
  // Máy không nạp được mô hình thì đưa con trỏ vào ô Lệnh rồi mở bảng đọc chính tả của Windows (cần mạng).
  window.SpeechRecognition = window.webkitSpeechRecognition = window.TaoNgheTaiMay({
    khiHong(nghe) {
      nghe.bao('service-not-allowed');
      setTimeout(() => window.go?.main?.Khung?.NoiThanhChu(), 150);
    },
  });

  // Liên kết ra trang ngoài mở bằng trình duyệt của máy, không mở đè trong phần mềm.
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a || a.hasAttribute('download') || !/^(https?|mailto|tel):/i.test(a.href) || a.origin === location.origin) return;
    e.preventDefault();
    window.runtime.BrowserOpenURL(a.href);
  }, true);

  document.addEventListener('keydown', async e => {
    if (e.key !== 'F11') return;
    e.preventDefault();
    if (await window.runtime.WindowIsFullscreen()) window.runtime.WindowUnfullscreen();
    else window.runtime.WindowFullscreen();
  });
})();
