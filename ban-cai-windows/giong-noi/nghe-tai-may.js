/* Nhận giọng nói ngay trên máy, không cần mạng. Cùng cách gọi với SpeechRecognition của trình duyệt
   nên phần mềm dùng được luôn. Mô hình (khoảng 80 MB) chỉ nạp khi bấm Giọng nói lần đầu. */
window.TaoNgheTaiMay = ({ goc = '/giong-noi/', khiHong } = {}) => {
  let tho = null, dangNghe = null;
  function layTho() {
    if (tho) return tho;
    const w = tho = new Worker(goc + 'tho-nghe.mjs', { type: 'module' });
    w.onmessage = ({ data }) => {
      if (data.hong) { tho = null; w.terminate(); }
      dangNghe?.nhan(data);
    };
    w.onerror = e => { e.preventDefault(); tho = null; w.terminate(); dangNghe?.nhan({ loi: e.message || 'worker', hong: true }); };
    return w;
  }
  return class NgheTaiMay {
    static taiMay = true; // âm thanh không gửi ra ngoài
    async start() {
      dangNghe = this;
      try {
        const w = layTho();
        this.mic = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        this.ctx = new AudioContext({ sampleRate: 16000 });
        await this.ctx.audioWorklet.addModule(goc + 'lay-tieng.js');
        if (this.daDung) return this.dong();
        this.nut = new AudioWorkletNode(this.ctx, 'lay-tieng', { numberOfOutputs: 0 });
        this.nut.port.onmessage = ({ data }) => w.postMessage(data, [data.buffer]);
        this.ctx.createMediaStreamSource(this.mic).connect(this.nut);
        // Rút micro giữa chừng thì dừng, không để nút sáng mãi.
        this.mic.getTracks()[0].onended = () => this.stop();
      } catch (e) {
        this.tat();
        this.bao({ NotAllowedError: 'not-allowed', NotFoundError: 'audio-capture', NotReadableError: 'audio-capture' }[e.name] ?? 'audio-capture');
        this.ketThuc();
      }
    }
    stop() {
      if (this.daDung) return;
      this.daDung = true;
      if (!this.ctx) return; // còn đang chờ cho phép micro, start() sẽ tự đóng
      this.tat();
      tho ? tho.postMessage('dung') : this.ketThuc();
    }
    abort() { this.stop(); }
    dong() { this.tat(); this.ketThuc(); }
    tat() {
      if (this.nut) this.nut.port.onmessage = null;
      this.mic?.getTracks().forEach(t => { t.onended = null; t.stop(); });
      if (this.ctx?.state !== 'closed') this.ctx?.close();
    }
    ketThuc() { if (dangNghe === this) dangNghe = null; if (!this.xong) { this.xong = true; this.onend?.(); } }
    bao(error) { this.onerror?.({ error }); }
    nhan({ tam, cau, het, loi, hong }) {
      if (loi !== undefined) {
        console.error('Giọng nói:', loi);
        this.tat();
        if (hong && khiHong) khiHong(this); else this.bao('may-nghe');
        this.ketThuc();
      } else if (het) this.ketThuc();
      else if (cau || tam) {
        const r = [{ transcript: cau || tam }];
        r.isFinal = !!cau;
        this.onresult?.({ resultIndex: 0, results: [r] });
      }
    }
  };
};
