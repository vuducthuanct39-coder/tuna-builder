/* Cầu nối giữa phần mềm và khung cửa sổ Windows, chạy trước mã của phần mềm. */
(() => {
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
