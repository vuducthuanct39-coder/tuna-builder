// Nhận dạng tiếng nói tiếng Việt chạy trên máy: âm thanh 16 kHz -> chữ.
// Mô hình Zipformer transducer (xem GIAY-PHEP.txt), chạy bằng ONNX Runtime Web.
import { docTuVung, suaChu } from './sua-chu.mjs';

const MAU = 16000, KHUNG = 400, BUOC = 160, FFT = 512, MEL = 80;

// ---- Đặc trưng âm thanh: log-mel 80 dải, đúng cách tính của Kaldi mà mô hình đã học ----
const cuaSo = Float32Array.from({ length: KHUNG }, (_, i) => (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (KHUNG - 1))) ** 0.85);
const bangMel = (() => {
  const mel = f => 1127 * Math.log(1 + f / 700), thap = mel(20), cao = mel(MAU / 2 - 400), d = (cao - thap) / (MEL + 1);
  return Array.from({ length: MEL }, (_, b) => {
    const trai = thap + b * d, giua = trai + d, phai = giua + d, w = [];
    let dau = -1;
    for (let i = 0; i < FFT / 2; i++) {
      const m = mel(i * MAU / FFT);
      if (m <= trai || m >= phai) continue;
      if (dau < 0) dau = i;
      w.push(m <= giua ? (m - trai) / d : (phai - m) / d);
    }
    return { dau, w };
  });
})();
const cosFft = Float64Array.from({ length: FFT / 2 }, (_, i) => Math.cos(2 * Math.PI * i / FFT));
const sinFft = Float64Array.from({ length: FFT / 2 }, (_, i) => -Math.sin(2 * Math.PI * i / FFT));
function fft(re, im) {
  for (let i = 1, j = 0; i < FFT; i++) {
    let bit = FFT >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let n = 2; n <= FFT; n <<= 1) {
    const nua = n >> 1, nhay = FFT / n;
    for (let i = 0; i < FFT; i += n) for (let k = 0; k < nua; k++) {
      const a = i + k, b = a + nua, c = cosFft[k * nhay], s = sinFft[k * nhay];
      const r = re[b] * c - im[b] * s, t = re[b] * s + im[b] * c;
      re[b] = re[a] - r; im[b] = im[a] - t; re[a] += r; im[a] += t;
    }
  }
}
export function dacTrung(am) {
  const T = Math.floor((am.length + BUOC / 2) / BUOC), ra = new Float32Array(T * MEL);
  const re = new Float64Array(FFT), im = new Float64Array(FFT), n = am.length;
  for (let t = 0; t < T; t++) {
    re.fill(0); im.fill(0);
    const dau = t * BUOC + BUOC / 2 - KHUNG / 2;
    let tb = 0;
    for (let i = 0; i < KHUNG; i++) { // ra ngoài hai đầu thì soi gương
      let j = dau + i;
      while (j < 0 || j >= n) j = j < 0 ? -j - 1 : 2 * n - 1 - j;
      tb += re[i] = am[j];
    }
    tb /= KHUNG;
    for (let i = 0; i < KHUNG; i++) re[i] -= tb;
    for (let i = KHUNG - 1; i > 0; i--) re[i] -= 0.97 * re[i - 1];
    re[0] -= 0.97 * re[0];
    for (let i = 0; i < KHUNG; i++) re[i] *= cuaSo[i];
    fft(re, im);
    for (let b = 0; b < MEL; b++) {
      const { dau: d, w } = bangMel[b];
      let e = 0;
      for (let i = 0; i < w.length; i++) e += w[i] * (re[d + i] ** 2 + im[d + i] ** 2);
      ra[t * MEL + b] = Math.log(Math.max(e, 1.1920929e-7));
    }
  }
  return { T, ra };
}

// ---- Từ vựng gợi ý: cây các câu lệnh, đi đúng câu thì được cộng điểm (Aho–Corasick) ----
class GoiY {
  constructor(cau, diem) {
    this.goc = { con: new Map(), diem: 0, tong: 0, het: false, lui: null };
    for (const c of cau) {
      let nut = this.goc;
      for (const t of c) {
        if (!nut.con.has(t)) nut.con.set(t, { con: new Map(), diem, tong: nut.tong + diem, het: false, lui: null });
        nut = nut.con.get(t);
      }
      nut.het = true;
    }
    const hang = [this.goc];
    for (const nut of hang) for (const [t, c] of nut.con) {
      let l = nut.lui;
      while (l && !l.con.has(t)) l = l.lui;
      c.lui = l ? l.con.get(t) : this.goc;
      hang.push(c);
    }
  }
  // Trả về [điểm cộng thêm, nút mới]. Bỏ dở giữa câu thì trừ lại phần đã cộng, trọn câu thì giữ.
  buoc(nut, t) {
    let g = nut;
    while (g && !g.con.has(t)) g = g.lui;
    const moi = g ? g.con.get(t) : this.goc;
    let cong = moi.tong - nut.tong;
    for (let n = moi; n && n !== this.goc; n = n.lui) if (n.het) { cong += n.tong; break; }
    return [cong, moi];
  }
  ket(nut) { return -nut.tong; }
}

// Tách chữ thành mã của mô hình (BPE: mã đứng trước trong bảng được ghép trước).
function tachMa(chu, bang) {
  const ra = [];
  for (const tu of chu.toUpperCase().normalize('NFC').split(/\s+/)) {
    let m = ['▁', ...tu];
    for (;;) {
      let vt = -1, nho = Infinity;
      for (let i = 0; i + 1 < m.length; i++) { const id = bang.get(m[i] + m[i + 1]); if (id !== undefined && id < nho) { nho = id; vt = i; } }
      if (vt < 0) break;
      m.splice(vt, 2, m[vt] + m[vt + 1]);
    }
    for (const x of m) { const id = bang.get(x); if (id === undefined) return null; ra.push(id); }
  }
  return ra;
}

export class NhanDang {
  // tep: { encoder, decoder, joiner: ArrayBuffer, tokens: chữ, tuVung: chữ (mỗi dòng một câu gợi ý) }
  static async tao(ort, tep, { diem = 2, rong = 4, phatTrong = 1 } = {}) {
    const k = new NhanDang();
    const chon = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
    k.ort = ort;
    k.rong = rong;
    k.phatTrong = phatTrong;
    k.enc = await ort.InferenceSession.create(tep.encoder, chon);
    k.dec = await ort.InferenceSession.create(tep.decoder, chon);
    k.joi = await ort.InferenceSession.create(tep.joiner, chon);
    k.ma = [];
    const bang = new Map();
    for (const d of tep.tokens.split('\n')) { const m = /^(\S+)\s+(\d+)\s*$/.exec(d); if (m) { k.ma[+m[2]] = m[1]; bang.set(m[1], +m[2]); } }
    k.tuVung = docTuVung(tep.tuVung);
    // Câu có chỗ đọc số thì chỉ gợi ý phần chữ, tách ở dấu #. Một chữ lẻ thì không, dễ bị nghe thừa.
    const cau = [...new Set(k.tuVung.flatMap(c => c.tu.join(' ').split('#').map(s => s.trim()).filter(s => s.includes(' '))))].map(s => tachMa(s, bang)).filter(Boolean);
    k.goiY = new GoiY(cau, diem);
    k.nho = new Map(); // kết quả decoder theo hai mã gần nhất
    return k;
  }

  async giaiMa(ds) {
    const thieu = [...new Set(ds.filter(y => !this.nho.has(y)))];
    if (thieu.length) {
      const y = BigInt64Array.from(thieu.flatMap(s => s.split(',').map(BigInt)));
      const { decoder_out: o } = await this.dec.run({ y: new this.ort.Tensor('int64', y, [thieu.length, 2]) });
      if (this.nho.size > 5000) this.nho.clear();
      thieu.forEach((s, i) => this.nho.set(s, o.data.slice(i * 512, i * 512 + 512)));
    }
    const ra = new Float32Array(ds.length * 512);
    ds.forEach((s, i) => ra.set(this.nho.get(s), i * 512));
    return ra;
  }

  // am: Float32Array 16 kHz, biên độ -1..1. Trả về chữ thường.
  async nghe(am, { tho = false } = {}) {
    const { T, ra: x } = dacTrung(am);
    if (T < 20) return '';
    const { Tensor } = this.ort;
    const e = await this.enc.run({ x: new Tensor('float32', x, [1, T, MEL]), x_lens: new Tensor('int64', BigInt64Array.of(BigInt(T)), [1]) });
    const E = e.encoder_out.data, n = Number(e.encoder_out_lens.data[0]);
    let gt = [{ ma: [], ctx: '0,0', d: 0, nut: this.goiY.goc, khoa: '' }];
    for (let t = 0; t < n; t++) {
      const m = gt.length, khung = E.subarray(t * 512, t * 512 + 512), lap = new Float32Array(m * 512);
      for (let i = 0; i < m; i++) lap.set(khung, i * 512);
      const { logit } = await this.joi.run({ encoder_out: new Tensor('float32', lap, [m, 512]), decoder_out: new Tensor('float32', await this.giaiMa(gt.map(g => g.ctx)), [m, 512]) });
      const V = logit.dims[1], L = logit.data, ung = [];
      for (let i = 0; i < m; i++) {
        let max = -Infinity, tong = 0;
        for (let v = 0; v < V; v++) if (L[i * V + v] > max) max = L[i * V + v];
        for (let v = 0; v < V; v++) tong += Math.exp(L[i * V + v] - max);
        const log = max + Math.log(tong), g = gt[i];
        // Xét khoảng trống và các mã có điểm khá; cộng điểm gợi ý trước khi chọn.
        for (let v = 0; v < V; v++) {
          const p = L[i * V + v] - log;
          if (v && p < -9 || v === 2) continue;
          if (!v || v === 1) { if (!v) ung.push({ d: g.d + p - this.phatTrong, g, v: 0 }); continue; }
          const [cong, nut] = this.goiY.buoc(g.nut, v);
          ung.push({ d: g.d + p + cong, g, v, nut });
        }
      }
      ung.sort((a, b) => b.d - a.d);
      const moi = new Map();
      for (const u of ung) {
        const khoa = u.v ? u.g.khoa + ',' + u.v : u.g.khoa, co = moi.get(khoa);
        if (co) { co.d += Math.log1p(Math.exp(u.d - co.d)); continue; }
        if (moi.size >= this.rong) continue;
        moi.set(khoa, u.v ? { ma: [...u.g.ma, u.v], ctx: u.g.ctx.split(',')[1] + ',' + u.v, d: u.d, nut: u.nut, khoa } : { ...u.g, d: u.d });
      }
      gt = [...moi.values()];
    }
    for (const g of gt) g.d += this.goiY.ket(g.nut);
    gt.sort((a, b) => b.d - a.d);
    const chu = gt[0].ma.map(v => this.ma[v]).join('').replace(/▁/g, ' ').trim().toLowerCase();
    return tho ? chu : suaChu(chu, this.tuVung);
  }
}
