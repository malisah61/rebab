/* Kaydın perdesini hızını bozmadan kaydırır (WSOLA ile uzatma + yeniden örnekleme). */
(function (kok) {
  'use strict';
  function perde(L, R, sr, oran, ilerle) {
    if (Math.abs(oran - 1) < 1e-4) return { L, R };
    const N = L.length, W = Math.round(sr * .06) & ~1, H = W >> 1, ara = Math.round(sr * .012), kan = R ? [L, R] : [L], M = Math.floor(N * oran) + W * 2, gec = kan.map(() => new Float32Array(M)), w = new Float32Array(W);
    for (let i = 0; i < W; i++) w[i] = .5 - .5 * Math.cos(2 * Math.PI * (i + .5) / W);
    const mono = new Float32Array(N); for (let i = 0; i < N; i++) mono[i] = R ? (L[i] + R[i]) / 2 : L[i];
    let once = 0; const K = Math.floor((N * oran) / H);
    for (let k = 0; k <= K; k++) {
      let a = Math.round(k * H / oran);
      if (k) { const dogal = once + H; let en = -Infinity, eb = 0; const s = 4; for (let d = -ara; d <= ara; d += 2) { let c = 0, e = 1e-9; for (let i = 0; i < W; i += s) { const p = dogal + i, q = a + d + i; if (p < N && q >= 0 && q < N) { c += mono[p] * mono[q]; e += mono[q] * mono[q]; } } c /= Math.sqrt(e); if (c > en) { en = c; eb = d; } } a += eb; }
      for (let c = 0; c < kan.length; c++) { const x = kan[c], y = gec[c], o = k * H; for (let i = 0; i < W; i++) { const q = a + i; if (q >= 0 && q < N && o + i < M) y[o + i] += x[q] * w[i]; } }
      once = a; if (ilerle && !(k & 255)) ilerle(k / K);
    }
    const al = y => { const o = new Float32Array(N); for (let i = 0; i < N; i++) { const p = i * oran, a = Math.floor(p), f = p - a, y0 = y[a - 1] || 0, y1 = y[a] || 0, y2 = y[a + 1] || 0, y3 = y[a + 2] || 0, c1 = .5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - .5 * y3, c3 = .5 * (y3 - y0) + 1.5 * (y1 - y2); o[i] = ((c3 * f + c2) * f + c1) * f + y1; } return o; };
    return { L: al(gec[0]), R: R ? al(gec[1]) : null };
  }
  const Kaydir = { perde }; if (typeof module !== 'undefined' && module.exports) module.exports = Kaydir; kok.Kaydir = Kaydir;
})(typeof globalThis !== 'undefined' ? globalThis : self);
