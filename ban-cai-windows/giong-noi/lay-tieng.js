// Chạy ở luồng âm thanh: gom tiếng từ micro thành từng gói 64 ms rồi chuyển ra.
registerProcessor('lay-tieng', class extends AudioWorkletProcessor {
  constructor() { super(); this.goi = new Float32Array(1024); this.n = 0; }
  process([[kenh]]) {
    if (kenh) for (const x of kenh) {
      this.goi[this.n++] = x;
      if (this.n === this.goi.length) { this.port.postMessage(this.goi.slice()); this.n = 0; }
    }
    return true;
  }
});
