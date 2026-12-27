/* Ezgi çıkarma: bir kayıttaki ana ezginin perdesini 10 ms adımla bulur (Hz, 0 = ses yok).
   Yöntem: spektrum tepeleri → harmonik toplama → Viterbi ile en olası sürekli çizgi → ince ayar. */
(function (kok) {
  'use strict';

  class FFT {
    constructor(n) {
      this.n = n;
      const b = Math.log2(n) | 0, c = this.c = new Float64Array(n / 2), s = this.s = new Float64Array(n / 2);
      for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = -Math.sin(2 * Math.PI * i / n); }
      const r = this.r = new Uint32Array(n);
      for (let i = 0; i < n; i++) { let x = i, y = 0; for (let j = 0; j < b; j++) { y = (y << 1) | (x & 1); x >>= 1; } r[i] = y; }
    }
    ileri(re, im) {
      const n = this.n, r = this.r, c = this.c, s = this.s;
      for (let i = 0; i < n; i++) { const j = r[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let i = 0; i < n; i += 2) {
        const a = re[i], b = im[i], x = re[i + 1], y = im[i + 1];
        re[i] = a + x; im[i] = b + y; re[i + 1] = a - x; im[i + 1] = b - y;
      }
      for (let h = 2, st = n >> 2; h < n; h <<= 1, st >>= 1) {
        for (let i = 0; i < n; i += h << 1) {
          for (let j = 0, k = 0; j < h; j++, k += st) {
            const p = i + j, q = p + h, wr = c[k], wi = s[k], xr = re[q] * wr - im[q] * wi, xi = re[q] * wi + im[q] * wr;
            re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
          }
        }
      }
    }
    geri(re, im) { this.ileri(im, re); const k = 1 / this.n; for (let i = 0; i < this.n; i++) { re[i] *= k; im[i] *= k; } }
  }

  const hann = n => Float64Array.from({ length: n }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * (i + .5) / n));
  const VARSAYILAN = {
    alt: 82, ust: 1000,          // aranan ezgi sınırları (Hz)
    pencere: 2048, adim: 160,    // 16 kHz'de 128 ms / 10 ms
    N: 16, alfa: .82, beta: 1, yari: 6, esikDb: 45, ustFrek: 5000, bas: 300,
    aday: 12, enKucuk: .25, merkez: .7,
    lamE: 1, serbest: 4, egim: .04, sicra: 1.1, oktav: .8, ortAgir: .55,
    sesEsik: .16, sr: 16000
  };

  /** L, R: 16 kHz Float32Array (tek kanalda R = null). */
  function cikar(L, R, ayar, ilerle) {
    const o = Object.assign({}, VARSAYILAN, ayar), sr = o.sr, W = o.pencere, F = W, fft = new FFT(F), w = hann(W);
    const T = Math.floor(L.length / o.adim) + 1, BPO = 120, B = Math.ceil(BPO * Math.log2(o.ust / o.alt)) + 1, la = Math.log2(o.alt);
    const re = new Float64Array(F), im = new Float64Array(F), kMax = Math.min(F / 2 - 2, Math.floor(o.ustFrek * F / sr)), kMin = Math.max(2, Math.floor(55 * F / sr));
    const mag = new Float64Array(F / 2 + 1), mag2 = new Float64Array(F / 2 + 1), S = new Float64Array(B + 2);
    const ha = new Float64Array(o.N + 1), hl = new Float64Array(o.N + 1);
    for (let h = 1; h <= o.N; h++) { ha[h] = Math.pow(o.alfa, h - 1); hl[h] = BPO * Math.log2(h); }
    const K = o.aday, cp = new Float32Array(T * K).fill(-1), cs = new Float32Array(T * K), tepeN = new Uint16Array(T), TP = 64;
    const tf = new Float32Array(T * TP), ta = new Float32Array(T * TP), guc = new Float32Array(T), enb = new Float32Array(T);
    const vur = new Float32Array(T), onc = new Float32Array(F / 2 + 1), onc2 = new Float32Array(F / 2 + 1);
    const pf = new Float64Array(400), pa = new Float64Array(400), agir = new Float64Array(F / 2 + 1);
    for (let k = 1; k <= F / 2; k++) { const f = k * sr / F; agir[k] = f * f / (f * f + o.bas * o.bas); }

    const kare = (t, m) => {
      // spektrum tepeleri (Hann için kapalı biçim ara değer)
      let mx = 0, e = 0; for (let k = kMin; k <= kMax; k++) { if (m[k] > mx) mx = m[k]; e += m[k] * m[k]; }
      guc[t] = Math.sqrt(e);
      if (mx < 1e-6) return;
      const es = mx * Math.pow(10, -o.esikDb / 20); let n = 0;
      for (let k = kMin; k <= kMax && n < 400; k++) {
        const a = m[k]; if (a < es || a <= m[k - 1] || a < m[k + 1]) continue;
        let d; if (m[k + 1] > m[k - 1]) { const q = m[k + 1] / a; d = (2 * q - 1) / (q + 1); } else { const q = m[k - 1] / a; d = -(2 * q - 1) / (q + 1); }
        if (d > .6 || d < -.6) d = 0;
        const ge = Math.abs(d) < 1e-4 ? 1 : Math.PI * d / Math.sin(Math.PI * d) * (1 - d * d);
        pf[n] = (k + d) * sr / F; pa[n] = a * ge * agir[k]; n++;
      }
      // en güçlü TP tepe sonraki ince ayar için saklanır
      let sec = n; if (n > TP) { const s = Array.from(pa.subarray(0, n)).sort((a, b) => b - a)[TP - 1]; let j = 0; for (let i = 0; i < n && j < TP; i++) if (pa[i] >= s) { tf[t * TP + j] = pf[i]; ta[t * TP + j] = pa[i]; j++; } sec = j; }
      else for (let i = 0; i < n; i++) { tf[t * TP + i] = pf[i]; ta[t * TP + i] = pa[i]; }
      tepeN[t] = sec;
      S.fill(0); const y = o.yari;
      for (let i = 0; i < n; i++) {
        const l = BPO * (Math.log2(pf[i]) - la), a = o.beta === 1 ? pa[i] : Math.pow(pa[i], o.beta);
        for (let h = 1; h <= o.N; h++) {
          const p = l - hl[h]; if (p > B - 1) continue; if (p < 0) break;
          const a0 = Math.max(0, Math.ceil(p - y)), a1 = Math.min(B - 1, Math.floor(p + y)), g = a * ha[h];
          for (let b = a0; b <= a1; b++) { const c = Math.cos((b - p) * Math.PI / (2 * y)); S[b] += g * c * c; }
        }
      }
      // aday tepeler
      let sm = 0; for (let b = 0; b < B; b++) if (S[b] > sm) sm = S[b];
      enb[t] = sm; if (!sm) return;
      const i0 = t * K; let c = 0;
      for (let b = 1; b < B - 1; b++) {
        const v = S[b]; if (v < sm * o.enKucuk || v <= S[b - 1] || v < S[b + 1]) continue;
        const d = .5 * (S[b - 1] - S[b + 1]) / (S[b - 1] - 2 * v + S[b + 1] - 1e-12);
        let j; if (c < K) j = c++; else { j = 0; for (let q = 1; q < K; q++) if (cs[i0 + q] < cs[i0 + j]) j = q; if (cs[i0 + j] >= v) continue; }
        cp[i0 + j] = b + d; cs[i0 + j] = v;
      }
    };

    // vuruş (atak) işlevi: iki kare öncesine göre artan enerji
    let akGec = [onc, onc2];
    const akis = (t, m) => { let s = 0; const p = akGec[t & 1]; for (let k = kMin; k <= kMax; k++) { const v = Math.log(1 + 40 * m[k]), d = v - p[k]; if (d > 0) s += d; p[k] = v; } vur[t] = t < 3 ? 0 : s; };

    const ikili = R ? 1 : 2, ham = new Float64Array(F / 2 + 1);
    for (let t = 0; t < T; t += ikili) {
      const a = t * o.adim - W / 2;
      if (R) for (let i = 0; i < W; i++) { const j = a + i, v = j >= 0 && j < L.length; re[i] = v ? L[j] * w[i] : 0; im[i] = v ? R[j] * w[i] : 0; }
      else for (let i = 0; i < W; i++) { const j = a + i, q = j + o.adim; re[i] = j >= 0 && j < L.length ? L[j] * w[i] : 0; im[i] = q >= 0 && q < L.length ? L[q] * w[i] : 0; }
      fft.ileri(re, im);
      for (let k = kMin - 1; k <= kMax + 1; k++) {
        const a1 = re[k], b1 = im[k], a2 = re[F - k], b2 = im[F - k];
        const lr = (a1 + a2) / 2, li = (b1 - b2) / 2, rr = (b1 + b2) / 2, ri = (a2 - a1) / 2;
        if (R) {
          const mr = (lr + rr) / 2, mi = (li + ri) / 2, el = lr * lr + li * li, er = rr * rr + ri * ri;
          const c = Math.max(0, 2 * (lr * rr + li * ri) / (el + er + 1e-20));   // ortadan gelen ses ≈ 1
          ham[k] = Math.sqrt(mr * mr + mi * mi); mag[k] = ham[k] * (1 - o.merkez + o.merkez * c * c);
        } else { mag[k] = Math.sqrt(lr * lr + li * li); mag2[k] = Math.sqrt(rr * rr + ri * ri); }
      }
      kare(t, mag); akis(t, R ? ham : mag); if (!R && t + 1 < T) { kare(t + 1, mag2); akis(t + 1, mag2); }
      if (ilerle && t % 500 < ikili) ilerle(.9 * t / T);
    }

    // ---- en olası çizgi ----
    const seviye = new Float32Array(T); { const s = Array.from(enb).filter(x => x > 0).sort((a, b) => a - b); const r = s.length ? s[Math.floor(s.length * .85)] : 1; for (let t = 0; t < T; t++) seviye[t] = Math.min(1, enb[t] / (r * .35)); }
    const yolBul = ort => {
      const mal = new Float64Array(K).fill(0), yeni = new Float64Array(K), geri = new Int8Array(T * K).fill(-1); let once = -1;
      for (let t = 0; t < T; t++) {
        const i0 = t * K; if (!enb[t]) continue; let enIyi = Infinity;
        for (let j = 0; j < K; j++) {
          const p = cp[i0 + j]; if (p < 0) { yeni[j] = Infinity; continue; }
          let em = -Math.log(cs[i0 + j] / enb[t]) * o.lamE; if (ort) { const d = Math.abs(p - ort[t]) / BPO; if (d > .45) em += o.ortAgir * (d - .45) * 2; }
          em *= seviye[t];
          let en = Infinity, kim = -1;
          if (once < 0) en = 0; else {
            const q0 = once * K, ara = t - once;
            for (let q = 0; q < K; q++) {
              const pp = cp[q0 + q]; if (pp < 0) continue; const d = Math.abs(p - pp); let g;
              if (d <= o.serbest) g = d * .01; else { g = Math.min(o.sicra + .15 * Math.min(2, d / BPO), .04 + (d - o.serbest) * o.egim * 3); const ok = Math.abs(d / BPO - Math.round(d / BPO)); if (d > 60 && ok < .06) g = o.sicra + o.oktav; }
              if (ara > 5) g *= .5;
              const m = mal[q] + g; if (m < en) { en = m; kim = q; }
            }
          }
          yeni[j] = en + em; geri[i0 + j] = kim; if (yeni[j] < enIyi) enIyi = yeni[j];
        }
        for (let j = 0; j < K; j++) mal[j] = yeni[j] - enIyi; once = t;
      }
      const yol = new Int8Array(T).fill(-1); let t = once; if (t < 0) return yol;
      let j = 0; for (let q = 1; q < K; q++) if (mal[q] < mal[j]) j = q;
      while (t >= 0) { yol[t] = j; const g = geri[t * K + j]; let u = t - 1; while (u >= 0 && !enb[u]) u--; if (g < 0) break; t = u; j = g; }
      return yol;
    };
    let yol = yolBul(null);
    if (o.ortAgir > 0) {   // ezginin gezindiği bölge: 6 sn'lik ağırlıklı ortalama; oktav kaçaklarını toplar
      for (let tur = 0; tur < 2; tur++) {
        const ort = new Float32Array(T), y = 300; let sa = 0, sp = 0; const ag = t => t >= 0 && t < T && yol[t] >= 0 ? cs[t * K + yol[t]] : 0, pp = t => cp[t * K + yol[t]];
        for (let t = -y; t < T; t++) { const e = t + y; let a = ag(e); if (a) { sa += a; sp += a * pp(e); } a = ag(t - y - 1); if (a) { sa -= a; sp -= a * pp(t - y - 1); } if (t >= 0) ort[t] = sa > 1e-9 ? sp / sa : B / 2; }
        yol = yolBul(ort);
      }
    }

    // ---- ince ayar + ses var/yok ----
    const f0 = new Float32Array(T), cik = new Float32Array(T);
    for (let t = 0; t < T; t++) {
      if (yol[t] < 0) continue; const j = t * K + yol[t]; cik[t] = cs[j];
      const f = o.alt * Math.pow(2, cp[j] / BPO); let sp = 0, sa = 0;
      for (let i = t * TP, e = i + tepeN[t]; i < e; i++) {
        const h = Math.round(tf[i] / f); if (h < 1 || h > 10) continue; const s = 1200 * Math.log2(tf[i] / h / f); if (Math.abs(s) > 45) continue;
        const a = ta[i] * Math.sqrt(h) * ha[h] * (1 - Math.abs(s) / 60); sp += a * s; sa += a;
      }
      f0[t] = f * Math.pow(2, (sa ? sp / sa : 0) / 1200);
    }
    // yerel seviyeye göre eşik (±8 sn içindeki güçlü yerlere oranla)
    const bl = 100, nb = Math.ceil(T / bl), bm = new Float32Array(nb);
    for (let b = 0; b < nb; b++) { const s = Array.from(cik.subarray(b * bl, Math.min(T, (b + 1) * bl))).sort((a, c) => a - c); bm[b] = s[Math.floor(s.length * .8)] || 0; }
    const gs = Array.from(bm).sort((a, b) => a - b), genel = gs[Math.floor(gs.length * .7)] || 0;
    for (let t = 0; t < T; t++) {
      const b = Math.floor(t / bl); let m = 0; for (let q = Math.max(0, b - 8); q <= Math.min(nb - 1, b + 8); q++) if (bm[q] > m) m = bm[q];
      if (cik[t] < o.sesEsik * Math.max(.5 * m, .35 * genel) * 1.6) f0[t] = 0;
    }
    if (ilerle) ilerle(1);
    return { f0, guc: cik, vurus: vur, adim: o.adim / sr };
  }

  /** Basit pencereli-sinc örnekleme hızı değişimi. */
  function ornekle(x, a, b) {
    if (a === b) return x;
    const r = b / a, n = Math.floor(x.length * r), y = new Float32Array(n), k = Math.min(1, r) * .94, g = Math.ceil(16 / k);
    for (let i = 0; i < n; i++) {
      const c = i / r, c0 = Math.floor(c); let s = 0, sw = 0;
      for (let j = c0 - g + 1; j <= c0 + g; j++) { if (j < 0 || j >= x.length) continue; const d = c - j, u = d * k * Math.PI, w = .5 + .5 * Math.cos(Math.PI * d / g), v = (Math.abs(u) < 1e-6 ? 1 : Math.sin(u) / u) * w; s += x[j] * v; sw += v; }
      y[i] = sw ? s / sw : 0;
    }
    return y;
  }

  const Ezgi = { FFT, hann, cikar, ornekle, VARSAYILAN };
  if (typeof module !== 'undefined' && module.exports) module.exports = Ezgi; kok.Ezgi = Ezgi;
})(typeof globalThis !== 'undefined' ? globalThis : self);
