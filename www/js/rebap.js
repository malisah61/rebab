/* Rebabı çaldırma: notalardan perde ve yay eğrileri → rebap sesi → boş tellerin titreşimi → dergâh yankısı.
   Ses, gerçek rebap kaydından gelir (ornek.js). Kayıt yüklenemezse at kılı yay ve deri göğüs hesapla taklit edilir. */
(function (kok) {
  'use strict';
  const Ezgi = kok.Ezgi || (typeof require !== 'undefined' ? require('./ezgi.js') : null), Ornek = kok.Ornek || (typeof require !== 'undefined' ? require('./ornek.js') : null);
  const SR = 32000, KH = 200;     // ses örnekleme, denetim hızı (Hz)
  const TARAK = .5, YER = .13;    // yayın tele değdiği yerin etkisi

  function rast(t) { let a = t >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

  /* Gövde: deri göğüs, çalınan seslerin temelini az, üst doğuşkanlarını çok destekler (hafif genizden, buğulu).
     [frekans, kazanç, keskinlik] */
  const GOVDE = [[280, .5, 4], [465, .95, 5], [715, 1.3, 6], [1010, 1.65, 6], [1420, 1.5, 7], [1930, 1.35, 6], [2650, 1.2, 5], [3600, .55, 5]];
  function govdeKazanc(f) {
    let s = .1; for (const [c, a, q] of GOVDE) { const x = f / c - c / f; s += a / Math.sqrt(1 + (q * x) ** 2) ** 1.5; }
    const alt = 1 / Math.sqrt(1 + Math.pow(230 / Math.max(20, f), 4)), ust = 1 / Math.sqrt(1 + Math.pow(f / 3300, 5));
    return s * (.25 + .75 * alt) * ust;
  }
  /** Kazanç eğrisinden (Hz → genlik) en küçük evreli süzgeç. */
  function suzgec(kazanc, n) {
    const N = n * 4, fft = new Ezgi.FFT(N), re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) { const k = i <= N / 2 ? i : N - i; re[i] = Math.log(Math.max(1e-4, kazanc(k * SR / N))); }
    fft.geri(re, im); for (let i = 1; i < N / 2; i++) { re[i] *= 2; re[N - i] = 0; im[i] = im[N - i] = 0; }
    fft.ileri(re, im); for (let i = 0; i < N; i++) { const e = Math.exp(re[i]), a = im[i]; re[i] = e * Math.cos(a); im[i] = e * Math.sin(a); }
    fft.geri(re, im); const h = new Float64Array(n); for (let i = 0; i < n; i++) h[i] = re[i] * (i < n * .6 ? 1 : .5 + .5 * Math.cos(Math.PI * (i / n - .6) / .4)); return h;
  }
  function evrisim(x, h) {   // örtüşme-ekleme
    const H = h.length; let N = 1; while (N < H * 4) N <<= 1; const B = N - H + 1, fft = new Ezgi.FFT(N), hr = new Float64Array(N), hi = new Float64Array(N); hr.set(h); fft.ileri(hr, hi);
    const y = new Float32Array(x.length + H), re = new Float64Array(N), im = new Float64Array(N);
    for (let p = 0; p < x.length; p += 2 * B) {   // iki bloğu tek karmaşık dönüşümle
      re.fill(0); im.fill(0); for (let i = 0; i < B; i++) { if (p + i < x.length) re[i] = x[p + i]; if (p + B + i < x.length) im[i] = x[p + B + i]; }
      fft.ileri(re, im); for (let k = 0; k < N; k++) { const a = re[k], b = im[k]; re[k] = a * hr[k] - b * hi[k]; im[k] = a * hi[k] + b * hr[k]; }
      fft.geri(re, im); for (let i = 0; i < N; i++) { if (p + i < y.length) y[p + i] += re[i]; if (p + B + i < y.length) y[p + B + i] += im[i]; }
    }
    return y;
  }

  /** Notalardan denetim eğrileri. notalar: [{ t, d, hz, bag }] (sn, Hz; bag = yay değişmeden bağlı). */
  function denetim(notalar, sure, o) {
    o = Object.assign({ kayma: .06, titre: 1, tohum: 5 }, o); const n = Math.ceil((sure + .8) * KH), f = new Float32Array(n), k = new Float32Array(n), y = [], r = rast(o.tohum);
    if (!notalar.length) return { f, k, yay: y };
    const lf = new Float32Array(n).fill(NaN);
    notalar.forEach((x, i) => { const a = Math.max(0, Math.round(x.t * KH)), s = notalar[i + 1], b = Math.min(n, Math.round((s && s.t - (x.t + x.d) < .09 ? s.t : x.t + x.d) * KH)); for (let j = a; j < b; j++) lf[j] = Math.log2(x.hz); });
    let son = Math.log2(notalar[0].hz); for (let j = 0; j < n; j++) { if (isNaN(lf[j])) lf[j] = son; else son = lf[j]; }
    // kaydırma: parmak tele değerken kısa süzülme (iki geçişli yumuşatma)
    const w = Math.max(1, Math.round(o.kayma * KH / 2)); let g = lf; for (let q = 0; q < 2; q++) { const z = new Float32Array(n); let s = 0; for (let j = -w; j <= w; j++) s += g[Math.max(0, Math.min(n - 1, j))]; for (let j = 0; j < n; j++) { z[j] = s / (2 * w + 1); s += g[Math.min(n - 1, j + w + 1)] - g[Math.max(0, j - w)]; } g = z; }
    let fz = 0; const tit = new Float32Array(n);
    notalar.forEach((x, i) => {
      const a = Math.round(x.t * KH), s = notalar[i + 1], bitis = s && s.t - (x.t + x.d) < .09 ? s.t : x.t + x.d, b = Math.min(n, Math.round(bitis * KH)), L = b - a; if (L < 2) return;
      const onceki = notalar[i - 1], bagli = x.bag && onceki && x.t - (onceki.t + onceki.d) < .09, sus = !s || s.t - bitis > .05, gu = x.g === undefined ? .8 + .12 * r() : x.g;
      if (!bagli) y.push(a / KH);
      const A = bagli ? Math.min(L / 3, 6) : Math.min(L * .45, (.05 + .05 * r()) * KH), R = Math.min(L * .4, (sus ? .16 : s.bag ? .01 : .035) * KH), hz = 5 + .7 * r(), gen = o.titre * (11 + 9 * r()) / 1200;
      for (let j = 0; j < L; j++) {
        const p = j / L; let e = gu * (x.d > .5 ? .84 + .16 * Math.sin(Math.PI * Math.min(1, p * 1.25)) : .92);
        if (j < A) e *= bagli ? .82 + .18 * j / A : .16 + .84 * Math.sin(Math.PI / 2 * j / A); if (j > L - R) e *= sus ? Math.pow((L - j) / R, 1.2) : .4 + .6 * (L - j) / R;
        if (a + j >= 0 && a + j < n) k[a + j] = Math.max(k[a + j], e);
        const u = j / KH - .22; if (x.d > .42 && u > 0 && a + j < n) { fz += 2 * Math.PI * hz / KH; tit[a + j] = gen * Math.min(1, u / .4) * Math.min(1, (L - j) / 12) * Math.sin(fz); }
      }
    });
    for (let j = 0; j < n; j++) f[j] = Math.pow(2, g[j] + tit[j]);
    return { f, k, yay: y };
  }

  /** Kayıttaki nağmenin kendisi: perde çizgisini bütün kaydırma ve titremeleriyle rebaba verir. */
  function nagme(f0, guc, adim, oran) {
    const T = f0.length, n = Math.ceil((T * adim + .8) * KH), f = new Float32Array(n), k = new Float32Array(n), y = [], lf = new Float32Array(T), e = new Float32Array(T), v = new Uint8Array(T);
    for (let t = 0; t < T; t++) v[t] = f0[t] > 0 ? 1 : 0;
    for (let t = 0; t < T;) { if (v[t]) { t++; continue; } let u = t; while (u < T && !v[u]) u++; if (u - t <= 9 && t > 0 && u < T) v.fill(1, t, u); t = u; }      // kısa boşlukları köprüle
    for (let t = 0; t < T;) { if (!v[t]) { t++; continue; } let u = t; while (u < T && v[u]) u++; if (u - t < 7) v.fill(0, t, u); t = u; }
    let s = 0; for (let t = 0; t < T; t++) if (f0[t] > 0) { s = Math.log2(f0[t]); break; } for (let t = 0; t < T; t++) { if (f0[t] > 0) s = Math.log2(f0[t]); lf[t] = s; }
    const m = new Float32Array(T); for (let t = 0; t < T; t++) { const a = lf[Math.max(0, t - 1)], b = lf[t], c = lf[Math.min(T - 1, t + 1)]; m[t] = Math.max(Math.min(a, b), Math.min(Math.max(a, b), c)); }
    const gs = Array.from(guc).filter(x => x > 0).sort((a, b) => a - b), ref = gs[Math.floor(gs.length * .85)] || 1; let en = 0;
    for (let t = 0; t < T; t++) { const h = v[t] ? Math.max(.3, Math.min(1, .42 + .58 * Math.pow(guc[t] / ref, .6))) : 0; en += (h - en) * (h > en ? .22 : .16); e[t] = en; if (v[t] && (t === 0 || !v[t - 1])) y.push(t * adim); }
    for (let j = 0; j < n; j++) { const x = j / KH / adim, a = Math.min(T - 1, Math.floor(x)), b = Math.min(T - 1, a + 1), q = Math.min(1, x - a), at = Math.abs(m[b] - m[a]) > .12 ? (q < .5 ? 0 : 1) : q; f[j] = Math.pow(2, m[a] * (1 - at) + m[b] * at) * (oran || 1); k[j] = x < T ? (e[a] * (1 - q) + e[b] * q) * .92 : 0; }
    return { f, k, yay: y, nagme: true };
  }

  /** Kudüm: "düm" (kalın) ve "tek" (ince) vuruşları. */
  function kudumEkle(y, vur, tepe) {
    const ses = {}, r = rast(3), yap = (f0, f1, son, gur, L) => { const n = Math.floor(SR * L), s = new Float32Array(n); let fz = 0, lp = 0; for (let i = 0; i < n; i++) { const t = i / SR; fz += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t * 28)) / SR; lp += .22 * ((r() * 2 - 1) - lp); s[i] = (Math.sin(fz) + .38 * Math.sin(fz * 1.59 + .4) * Math.exp(-t * 9) + .2 * Math.sin(fz * 2.14) * Math.exp(-t * 14)) * Math.exp(-t * son) * Math.min(1, i / 40) + lp * gur * Math.exp(-t * 55); } return s; };
    ses.d = yap(150, 92, 7.5, 1.3, .7); ses.t = yap(262, 205, 13, 1.6, .4); for (const v of vur) { const s = ses[v.tur], a = Math.round(v.t * SR), g = tepe * v.g * (v.tur === 'd' ? .5 : .33); for (let i = 0; i < s.length; i++) if (a + i >= 0 && a + i < y.length) y[a + i] += s[i] * g; }
  }

  /** Gerçek kayıttan: nota sesleri ve istenirse dem teli kayıttaki rebapla. */
  function kayittan(d, o, ilerle) {
    const y = Ornek.cal(d, o.banka, { tohum: o.tohum, dogal: d.nagme ? .35 : 1 }, ilerle); if (!o.dem) return y;
    const N = d.k.length, k = new Float32Array(N), f = new Float32Array(N).fill(o.dem), yay = []; let a = d.k.findIndex(v => v > .05), b = N - 1; while (b > 0 && d.k[b] < .05) b--; a = Math.max(0, a); for (let j = a; j < b; j++) { const p = (j - a) % 760; if (!p) yay.push(j / KH); k[j] = .3 * Math.min(1, (j - a) / 120, (b - j) / 90) * (1 - .25 * Math.max(0, 1 - Math.min(p, 760 - p) / 10)); }
    const z = Ornek.cal({ f, k, yay }, o.banka, { tohum: 31 }); for (let i = 0; i < y.length; i++) y[i] += z[i]; return y;
  }

  /** Kayıt yoksa: kodla üretilen ses. */
  function sentez(d, o, ilerle) {
    const n = Math.floor(d.f.length * SR / KH), x = new Float32Array(n), r = rast(o.tohum), hop = SR / KH;
    const ince = new Float32Array(d.f.length), genis = new Float32Array(d.f.length); { let a = 0, b = 0, c = 0; for (let i = 0; i < ince.length; i++) { a += (r() - .5 - a) * .22; b += (r() - .5 - b) * .035; c += (r() - .5 - c) * .07; ince[i] = a * 9 + b * 22; genis[i] = c * .62; } }
    const vurma = new Float32Array(d.f.length); for (const t of d.yay) { const i = Math.round(t * KH); for (let j = 0; j < 16; j++) if (i + j < vurma.length && i + j >= 0) vurma[i + j] = Math.max(vurma[i + j], Math.exp(-j / 4.5)); }
    let fz = 0, y1 = 0, y2 = 0, h1 = 0, h2 = 0, h3 = 0, sars = 0; const beta = YER;
    const saw = (p, dt) => { let v = 2 * p - 1; if (p < dt) { const t = p / dt; v -= t + t - t * t - 1; } else if (p > 1 - dt) { const t = (p - 1) / dt; v -= t * t + t + t + 1; } return v; };
    for (let i = 0; i < n; i++) {
      const c = i / hop, a = c | 0, b = a + 1 < d.f.length ? a + 1 : a, q = c - a, ku = (d.k[a] * (1 - q) + d.k[b] * q), vu = vurma[a] * (1 - q) + vurma[b] * q;
      const f = (d.f[a] * (1 - q) + d.f[b] * q) * (1 + ((ince[a] * (1 - q) + ince[b] * q) * (1 + 3.5 * vu) + sars) * .000578), dt = f / SR;
      fz += dt; if (fz >= 1) { fz -= 1; sars = (r() - .5) * (5 + 40 * vu); }
      if (ku < 1e-4) { x[i] = 0; y1 *= .99; y2 *= .99; continue; }
      let p2 = fz + beta + .02 * genis[a]; if (p2 >= 1) p2 -= 1; const s = saw(fz, dt) - TARAK * saw(p2, dt);
      const kap = 1500 + 3600 * ku, g = 1 - Math.exp(-2 * Math.PI * kap / SR); y1 += g * (s - y1); y2 += g * (y1 - y2);
      const w = r() * 2 - 1; h1 += .62 * (w - h1); h2 += .045 * (h1 - h2); const gn = h1 - h2, dar = Math.exp(-fz * 9) + .22;
      x[i] = ku * (1 + genis[a]) * (y2 * (1 - .35 * vu) + o.gurultu * gn * (.62 * dar * (1.25 - .5 * ku) + .9 * vu * dar));
      if (ilerle && (i & 0x3ffff) === 0) ilerle(.6 * i / n);
    }
    if (o.dem) {   // dem teli: karar sesini kesintisiz, hafifçe tutan ikinci tel
      const bas = d.k.findIndex(v => v > .05) * hop, r2 = rast(21); let son = d.k.length - 1; while (son > 0 && d.k[son] < .05) son--; son *= hop; let q = 0, z = 0, g1 = 0, g2 = 0, sal = 0; const dt = o.dem / SR;
      for (let i = Math.max(0, bas); i < Math.min(n, son); i++) { q += dt * (1 + sal * .0009); if (q >= 1) { q -= 1; sal += (r2() - .5 - sal) * .2; } let p2 = q + beta; if (p2 >= 1) p2 -= 1; const s = saw(q, dt) - TARAK * saw(p2, dt); g1 += .3 * (s - g1); g2 += .3 * (g1 - g2); z = Math.min(1, (i - bas) / (SR * .7), (son - i) / (SR * .5)); x[i] += z * .17 * (1 + .18 * Math.sin(i / SR * 1.7)) * (g2 + .1 * (r2() - .5)); }
    }
    return evrisim(x, suzgec(govdeKazanc, 1024)).subarray(0, n);
  }

  /** Denetim → ses. o: { banka: gerçek rebap sesleri (Ornek), teller: [Hz], yanki: 0..1, dem: Hz, vuruslar, tohum }. → { L, R, sr } */
  function cal(d, o, ilerle) {
    o = Object.assign({ banka: null, gurultu: 1, teller: [], yanki: .22, tohum: 9, dem: 0, vuruslar: null }, o); const n = Math.floor(d.f.length * SR / KH), y = o.banka ? kayittan(d, o, ilerle) : sentez(d, o, ilerle); if (ilerle) ilerle(.75);
    // boş tellerin kendiliğinden titreşmesi
    if (o.teller.length) { const ek = new Float32Array(n); for (const f of o.teller) { const D = SR / f - .5, a = Math.floor(D), q = D - a, L = a + 2, b = new Float32Array(L); let i0 = 0, lp = 0; const g = Math.pow(10, -3 / (f * 1.5)); for (let i = 0; i < n; i++) { let j = i0 - a; if (j < 0) j += L; let j2 = j - 1; if (j2 < 0) j2 += L; const v = b[j] * (1 - q) + b[j2] * q; lp = .5 * v + .5 * lp; b[i0] = y[i] * .016 + g * (v * .55 + lp * .45); ek[i] += v; if (++i0 >= L) i0 = 0; } } for (let i = 0; i < n; i++) y[i] += ek[i] * .55; }
    let tepe = 0; for (let i = 0; i < n; i++) { const v = Math.abs(y[i]); if (v > tepe) tepe = v; } if (o.vuruslar && o.vuruslar.length) { kudumEkle(y, o.vuruslar, tepe || .3); tepe = 0; for (let i = 0; i < n; i++) { const v = Math.abs(y[i]); if (v > tepe) tepe = v; } } const nk = tepe ? .62 / tepe : 1;
    const L = new Float32Array(n), R = new Float32Array(n), yk = o.yanki;
    if (yk > 0) {   // dergâh yankısı: 8 hatlı geri beslemeli ağ
      const B = [1031, 1277, 1511, 1801, 2089, 2333, 2689, 2999].map(v => new Float32Array(v)), ix = new Int32Array(8), lp = new Float64Array(8), g = B.map(b => Math.pow(10, -3 * b.length / SR / 1.9)), o8 = new Float64Array(8), on = new Float32Array(720); let oi = 0;
      for (let i = 0; i < n; i++) {
        const v = y[i] * nk, gir = on[oi]; on[oi] = v; if (++oi >= 720) oi = 0; let s = 0; for (let k = 0; k < 8; k++) { const z = B[k][ix[k]]; lp[k] += .52 * (z - lp[k]); o8[k] = lp[k] * g[k]; s += o8[k]; } s *= .25;
        for (let k = 0; k < 8; k++) { B[k][ix[k]] = o8[k] - s + gir * (k & 1 ? .5 : -.5); if (++ix[k] >= B[k].length) ix[k] = 0; }
        L[i] = v * (1 - yk * .35) + yk * (o8[0] + o8[2] - o8[4] + o8[6]) * 1.1; R[i] = v * (1 - yk * .35) + yk * (o8[1] - o8[3] + o8[5] + o8[7]) * 1.1;
      }
    } else for (let i = 0; i < n; i++) L[i] = R[i] = y[i] * nk;
    for (let i = 0; i < n; i++) { const a = L[i], b = R[i]; L[i] = a > .8 || a < -.8 ? Math.tanh(a) : a; R[i] = b > .8 || b < -.8 ? Math.tanh(b) : b; }
    if (ilerle) ilerle(1); return { L, R, sr: SR };
  }

  function wav(L, R, sr) {
    const n = L.length, c = R ? 2 : 1, b = new ArrayBuffer(44 + n * 2 * c), v = new DataView(b), s = (p, t) => { for (let i = 0; i < t.length; i++) v.setUint8(p + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 2 * c, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2 * c, true); v.setUint16(32, 2 * c, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2 * c, true);
    const o = new Int16Array(b, 44); for (let i = 0; i < n; i++) { o[i * c] = Math.max(-1, Math.min(1, L[i])) * 32767; if (R) o[i * c + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } return b;
  }

  const Rebap = { denetim, nagme, cal, wav, SR, KH };
  if (typeof module !== 'undefined' && module.exports) module.exports = Rebap; kok.Rebap = Rebap;
})(typeof globalThis !== 'undefined' ? globalThis : self);
