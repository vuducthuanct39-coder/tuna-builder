// Luồng phụ: nhận tiếng từ micro, tách từng câu nói, đổi thành chữ. Âm thanh không rời khỏi máy.
// Nhận: Float32Array 16 kHz, hoặc 'dung' để kết thúc. Gửi: { san }, { tam }, { cau }, { het }, { loi }.
import * as ort from './ort/ort.wasm.min.mjs';
import { NhanDang } from './nhan-dang.mjs';

const O = 512, NEN = 64;            // ô xét tiếng nói 32 ms, kèm 64 mẫu của ô trước
const TRUOC = 16000 * 0.4;          // giữ lại 0,4 s trước lúc bắt đầu nói để không mất chữ đầu
const LANG = 16000 * 0.55;          // im 0,55 s là hết câu
const DAI = 16000 * 12;             // câu dài quá 12 s thì cắt
const NHIP = 16000 * 0.8;           // cứ 0,8 s hiện chữ tạm một lần

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('./ort/', import.meta.url).href;

let doTieng, trangThai, truoc = new Float32Array(NEN), nd;
const cho = [];                     // tiếng chưa xét
let dem = new Float32Array(0);      // phần lẻ chưa đủ một ô
let cau = [], dai = 0, dangNoi = false, im = 0, lienTiep = 0, tamO = 0, dung = false, dangChay = false;

const tai = async (ten, chu) => {
  const r = await fetch(new URL('./mo-hinh/' + ten, import.meta.url));
  if (!r.ok) throw new Error('Thiếu tệp ' + ten);
  return chu ? r.text() : r.arrayBuffer();
};
const noi = ds => {
  const ra = new Float32Array(ds.reduce((s, x) => s + x.length, 0));
  let i = 0;
  for (const x of ds) { ra.set(x, i); i += x.length; }
  return ra;
};

async function coTieng(o) {
  const vao = noi([truoc, o]);
  truoc = o.slice(O - NEN);
  const { output, stateN } = await doTieng.run({
    input: new ort.Tensor('float32', vao, [1, O + NEN]), state: trangThai, sr: new ort.Tensor('int64', BigInt64Array.of(16000n), []) });
  trangThai = stateN;
  return output.data[0];
}
const trangMoi = () => new ort.Tensor('float32', new Float32Array(256), [2, 1, 128]);

async function hetCau() {
  const am = noi(cau);
  cau = []; dai = 0; im = 0; tamO = 0; dangNoi = false; lienTiep = 0;
  trangThai = trangMoi();
  const chu = await nd.nghe(am);
  postMessage(chu ? { cau: chu } : { tam: '' });
}

async function chay() {
  if (dangChay || !nd) return;
  dangChay = true;
  try {
    while (cho.length) {
      dem = noi([dem, ...cho.splice(0)]);
      while (dem.length >= O) {
        const o = dem.slice(0, O);
        dem = dem.slice(O);
        const p = await coTieng(o);
        cau.push(o); dai += O;
        if (!dangNoi) {
          lienTiep = p > 0.5 ? lienTiep + 1 : 0;
          if (lienTiep >= 3) { dangNoi = true; im = 0; tamO = dai; }
          else while (dai > TRUOC + lienTiep * O) dai -= cau.shift().length;
          continue;
        }
        im = p < 0.35 ? im + O : 0;
        if (im >= LANG || dai >= DAI) await hetCau();
        // Chỉ hiện chữ tạm khi không bị dồn việc.
        else if (dai - tamO >= NHIP && !im && !cho.length && dem.length < O) { tamO = dai; const chu = await nd.nghe(noi(cau)); if (chu) postMessage({ tam: chu }); }
      }
    }
    if (dung) {
      if (dangNoi) await hetCau();
      cau = []; dai = 0; lienTiep = 0; dem = new Float32Array(0); dung = false; trangThai = trangMoi();
      postMessage({ het: true });
    }
  } catch (e) { cho.length = 0; dung = false; postMessage({ loi: String(e?.message || e) }); }
  dangChay = false;
  if (cho.length || dung) chay();
}

onmessage = ({ data }) => {
  if (data === 'dung') dung = true; else cho.push(data);
  chay();
};

(async () => {
  const [encoder, decoder, joiner, tokens, tuVung, vad] = await Promise.all([tai('encoder.onnx'), tai('decoder.onnx'), tai('joiner.onnx'),
    tai('tokens.txt', 1), fetch(new URL('./tu-vung.txt', import.meta.url)).then(r => r.text()), tai('do-tieng.onnx')]);
  doTieng = await ort.InferenceSession.create(vad, { executionProviders: ['wasm'] });
  trangThai = trangMoi();
  nd = await NhanDang.tao(ort, { encoder, decoder, joiner, tokens, tuVung });
  await nd.nghe(new Float32Array(16000)); // chạy nháp một lần cho câu đầu khỏi chậm
  postMessage({ san: true });
  chay();
})().catch(e => postMessage({ loi: String(e?.message || e), hong: true }));
