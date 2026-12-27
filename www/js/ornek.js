/* Gerçek rebap sesi: kayıttaki rebabın kendi ses dalgalarıyla çalar.
   Kayıt titreşim titreşim işaretlenir, sabit duran sesler ayrılır; notalar bu gerçek titreşimlerin
   istenen perdede yeniden dizilmesiyle kurulur (perde eş zamanlı örtüştürme). Gövdenin rengi, yayın
   hışırtısı ve yay dönüşleri kayıttan gelir, kodla üretilmez. */
(function (kok) {
  'use strict';
  const Ezgi = kok.Ezgi || (typeof require !== 'undefined' ? require('./ezgi.js') : null);
  const SR = 32000, KH = 200;
  const sans = t => () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const orta = a => { const s = Float32Array.from(a).sort(); return s.length ? s[s.length >> 1] : 0; };

  /** İkinci dereceden alt kesim: oda uğultusunu atar. */
  function altKes(x, f) {
    const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / Math.SQRT2, a0 = 1 + al, b0 = (1 + c) / 2 / a0, b1 = -(1 + c) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0, y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
  }

  /** Sürekli zemin gürültüsünü kısar: her frekansta en sessiz anların düzeyi gürültü sayılır. */
  function temizle(x) {
    const N = 2048, H = 512, B = N / 2 + 1, T = Math.floor((x.length + N) / H), fft = new Ezgi.FFT(N), w = Float64Array.from({ length: N }, (_, i) => Math.sin(Math.PI * (i + .5) / N)), re = new Float64Array(N), im = new Float64Array(N), m = new Float32Array(T * B);
    const al = t => { const a = t * H - N / 2; for (let i = 0; i < N; i++) { const j = a + i; re[i] = j >= 0 && j < x.length ? x[j] * w[i] : 0; im[i] = 0; } fft.ileri(re, im); };
    for (let t = 0; t < T; t++) { al(t); for (let k = 0; k < B; k++) m[t * B + k] = Math.hypot(re[k], im[k]); }
    const ham = new Float32Array(B), s = new Float32Array(T), z = new Float32Array(B); for (let k = 0; k < B; k++) { for (let t = 0; t < T; t++) s[t] = m[t * B + k]; const q = s.slice().sort(); ham[k] = q[Math.floor(T * .1)] * 2.6; }
    for (let k = 0; k < B; k++) { const p = []; for (let j = Math.max(1, k - 10); j <= Math.min(B - 1, k + 10); j++) p.push(ham[j]); p.sort((a, b) => a - b); z[k] = Math.min(ham[k], p[p.length >> 2] * 1.6); }
    const g = new Float32Array(T * B); for (let t = 0; t < T; t++) for (let k = 0; k < B; k++) { const v = m[t * B + k], r = z[k] / (v + 1e-9); g[t * B + k] = Math.max(.16, Math.sqrt(Math.max(0, 1 - 1.3 * r * r))); }
    const y = new Float32Array(x.length);
    for (let t = 0; t < T; t++) {
      al(t); for (let k = 0; k < B; k++) { let a = 0, n = 0; for (let dt = -1; dt <= 1; dt++) { const u = t + dt; if (u < 0 || u >= T) continue; for (let dk = -1; dk <= 1; dk++) { const q = k + dk; if (q < 0 || q >= B) continue; const c = dt || dk ? 1 : 2; a += c * g[u * B + q]; n += c; } } a /= n; re[k] *= a; im[k] *= a; if (k && k < N / 2) { re[N - k] *= a; im[N - k] *= a; } }
      fft.geri(re, im); const a = t * H - N / 2; for (let i = 0; i < N; i++) { const j = a + i; if (j >= 0 && j < y.length) y[j] += re[i] * w[i] * .5; }
    }
    return y;
  }

  /** Kayıttan ses bankası. ham: tek kanal Float32Array. o: { temiz: false → gürültü ayıklamasız }. */
  function hazirla(ham, sr, o) {
    o = Object.assign({ temiz: true, alt: 90, ust: 950 }, o); let x = sr === SR ? ham : Ezgi.ornekle(ham, sr, SR); x = altKes(altKes(x, o.alt * .8), o.alt * .8); if (o.temiz) x = temizle(x);
    const { f0, adim } = Ezgi.cikar(Ezgi.ornekle(x, SR, 16000), null, { alt: o.alt, ust: o.ust }), T = f0.length, F = SR * adim, n = x.length;
    const guc = new Float32Array(T); for (let t = 0; t < T; t++) { let e = 0; const a = Math.max(0, Math.round((t - 1) * F)), b = Math.min(n, Math.round((t + 1) * F)); for (let i = a; i < b; i++) e += x[i] * x[i]; guc[t] = Math.sqrt(e / Math.max(1, b - a)); }
    // sabit duran sesler
    const ses = []; for (let t = 0; t < T;) {
      if (!(f0[t] > 0)) { t++; continue; } let u = t + 1, l = [Math.log2(f0[t])], m = l[0]; while (u < T && f0[u] > 0 && Math.abs(Math.log2(f0[u]) - m) * 1200 < 42) { l.push(Math.log2(f0[u])); u++; if (l.length < 30 || l.length % 5 === 0) m = orta(l); }
      if (u - t >= 12) { const hz = Math.pow(2, orta(l)), g = orta(guc.subarray(t, u)); let a = t, en = 1e9, ea = t; while (a > 0 && t - a < 16 && !ses.some(s => s.b > a)) { if (guc[a] < en) { en = guc[a]; ea = a; } a--; } ses.push({ a: t, b: u, hz, guc: g, yay: en < g * .42, ya: ea }); t = u; } else t++;
    }
    const ref = orta(ses.map(s => s.guc)); let iyi = [];
    for (const s of ses) {
      if (s.guc < ref * .22) continue; let i = isaretle(x, f0, F, s);
      if (i && i.q < .93 && s.hz / 2 > o.alt * .8) { const y = f0.slice(); for (let t = s.a; t < s.b; t++) y[t] /= 2; const j = isaretle(x, y, F, s); if (j && j.q > i.q + .05 && tekler(x, i, s.hz / 2) > .05) { i = j; s.hz /= 2; } }   // oktav yanılması
      if (!i || i.q < .72) continue; iyi.push(Object.assign(i, { hz: s.hz, yay: s.yay, sure: (s.b - s.a) * adim }));
    }
    if (iyi.length < 2) return null; hizala(x, iyi);
    // dalga dalga düzey
    for (const s of iyi) { const N = s.im.length, e = new Float32Array(N); for (let j = 0; j < N; j++) { const p = s.p[j], a = Math.max(0, Math.round(s.im[j] - 1.5 * p)), b = Math.min(n, Math.round(s.im[j] + 1.5 * p)); let v = 0; for (let i = a; i < b; i++) v += x[i] * x[i]; e[j] = Math.sqrt(v / Math.max(1, b - a)); } const y = new Float32Array(N), w = Math.max(2, Math.round(.03 * s.hz)); let t = 0, c = 0, a = 0, b = 0; for (let j = 0; j < N; j++) { while (b < N && b <= j + w) { t += e[b++]; c++; } while (a < j - w) { t -= e[a++]; c--; } y[j] = t / c; } s.e = y; s.duz = orta(y.subarray(s.ilk)); s.renk = parlak(x, s); }
    // içinde tıkırtı, konuşma gibi yabancı ses olan bölümleri dışarıda bırak
    { const h = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { a += .33 * (x[i] - a); b += .33 * (a - b); h[i] = x[i] - b; }
      for (const s of iyi) { const N = s.im.length, e = new Float32Array(N); for (let j = 0; j < N; j++) { const p = s.p[j], i0 = Math.max(0, Math.round(s.im[j] - p)), i1 = Math.min(n, Math.round(s.im[j] + p)); let v = 0; for (let i = i0; i < i1; i++) v += h[i] * h[i]; e[j] = Math.sqrt(v / Math.max(1, i1 - i0)); }
        const m = orta(e.subarray(s.ilk)); let en = [s.ilk, s.ilk], bas = s.ilk; for (let j = s.ilk; j <= N; j++) if (j === N || e[j] > m * 2.1 || s.e[j] < s.duz * .3) { if (j - bas > en[1] - en[0]) en = [bas, j]; bas = j + 1; } s.a = en[0]; s.z = en[1] - 1; s.temiz = (s.z - s.a + 1) / s.hz; } }
    iyi = iyi.filter(s => s.temiz >= .11); if (iyi.length < 2) return null; for (const s of iyi) s.sure = s.temiz;
    x = renkEsitle(x, iyi); for (const s of iyi) s.renk = parlak(x, s);
    const rk = orta(iyi.map(s => s.renk)); for (const s of iyi) { s.tek = tekler(x, s, s.hz); s.aykiri = Math.abs(Math.log2(s.renk / rk)) + (s.tek < .14 ? 2.5 : 0); }   // ikinci doğuşkanı baskın ses bir oktav tiz sanılır, geriye atılır
    return { x, ses: iyi };
  }

  /** Sesin enerjisinde f'nin tek katlarının payı; f gerçekten temel sesse belirgindir. */
  function tekler(x, s, f) { const a = Math.round(s.im[s.ilk]), n = Math.min(16000, Math.round(s.im[s.im.length - 1]) - a), g = c => { const w = 2 * Math.PI * c / SR, k = 2 * Math.cos(w); let p = 0, q = 0; for (let i = 0; i < n; i++) { const v = x[a + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / n)) + k * p - q; q = p; p = v; } return p * p + q * q - k * p * q; }; let t = 0, c = 0; for (let h = 1; h <= 12; h++) { const e = Math.max(g(h * f), g(h * f * 1.004), g(h * f * .996)); if (h % 2) t += e; c += e; } return t / (c + 1e-12); }

  /** Bir sesin titreşim işaretleri: komşu titreşimlerin en çok benzeştiği yerler. */
  function isaretle(x, f0, F, s) {
    const f = i => { const t = Math.max(s.a, Math.min(s.b - 1, i / F)), a = Math.floor(t), b = Math.min(s.b - 1, a + 1), q = t - a; return f0[a] * (1 - q) + f0[b] * q; }, o = Math.round((s.a + s.b) / 2 * F), P0 = SR / f(o); let m0 = o, mx = 0; for (let i = Math.round(o - P0 / 2); i < o + P0 / 2; i++) if (x[i] > mx) { mx = x[i]; m0 = i; }
    const bas = Math.max(0, s.a * F), son = Math.min(x.length - 2, (s.b - 1) * F), qs = [];
    const git = (m, y) => {   // y: +1 ileri, -1 geri
      const P = SR / f(m), W = Math.round(P), en = Math.max(2, Math.round(P * .13)); let e = -2, d0 = 0; const c = new Float64Array(2 * en + 1), a0 = Math.round(m) - W, h = Math.round(m + y * P) - W; if (a0 - en < 0 || h - en < 0 || h + 2 * W + en >= x.length || a0 + 2 * W >= x.length) return null;
      let ka = 0; for (let i = 0; i < 2 * W; i += 2) ka += x[a0 + i] * x[a0 + i];
      for (let d = -en; d <= en; d++) { let s1 = 0, s2 = 0; for (let i = 0; i < 2 * W; i += 2) { const b = x[h + d + i]; s1 += x[a0 + i] * b; s2 += b * b; } const r = s1 / Math.sqrt(ka * s2 + 1e-12) - .15 * (d / en) ** 2; c[d + en] = r; if (r > e) { e = r; d0 = d; } }
      const i = d0 + en; let ek = 0; if (i > 0 && i < 2 * en) { const p = c[i - 1], q = c[i], r = c[i + 1], z = p - 2 * q + r; if (z < 0) ek = .5 * (p - r) / z; } qs.push(e); return Math.round(m + y * P) + d0 + ek + (m - Math.round(m));
    };
    const ile = [m0], ger = []; for (let m = m0; ;) { m = git(m, 1); if (m === null || m > son) break; ile.push(m); } for (let m = m0; ;) { m = git(m, -1); if (m === null || m < bas) break; ger.push(m); }
    const im = ger.reverse().concat(ile); if (im.length < 14) return null; const q = orta(qs);
    // yay dönüşüyle başlayan seste, sesin tam doğduğu yere kadar geriye uzat
    let ilk = 0; if (s.yay) { const P = im[1] - im[0], d = Math.max(P * 2, s.ya * F); const o = []; for (let m = im[0] - P; m > d; m -= P) o.push(m); ilk = o.length; im.unshift(...o.reverse()); }
    const N = im.length, I = Float64Array.from(im), p = new Float32Array(N); for (let j = 0; j < N; j++) p[j] = j === 0 ? I[1] - I[0] : j === N - 1 ? I[j] - I[j - 1] : (I[j + 1] - I[j - 1]) / 2; return { im: I, p, ilk, q };
  }

  /** Bütün seslerin işaretlerini aynı evreye getirir; sesler birbirine geçerken dalgalar birbirini söndürmesin. */
  function hizala(x, ses) {
    const N = 64, bicim = s => { const y = new Float64Array(N); let c = 0; for (let j = s.ilk; j < s.im.length; j += Math.max(1, Math.floor((s.im.length - s.ilk) / 40))) { const m = s.im[j], p = s.p[j]; if (m + p >= x.length - 2) continue; for (let i = 0; i < N; i++) { const z = m + p * i / N, a = Math.floor(z), q = z - a; y[i] += x[a] * (1 - q) + x[a + 1] * q; } c++; } let e = 0; for (let i = 0; i < N; i++) e += y[i] * y[i]; e = Math.sqrt(e) || 1; for (let i = 0; i < N; i++) y[i] /= e; return y; };
    const b = ses.map(bicim); let r = b[ses.reduce((a, s, i) => s.sure > ses[a].sure ? i : a, 0)].slice(); const k = new Int32Array(ses.length);
    for (let q = 0; q < 3; q++) { const y = new Float64Array(N); b.forEach((v, i) => { let en = -9; for (let d = 0; d < N; d++) { let c = 0; for (let j = 0; j < N; j++) c += v[(j + d) % N] * r[j]; if (c > en) { en = c; k[i] = d; } } for (let j = 0; j < N; j++) y[j] += v[(j + k[i]) % N]; }); let e = 0; for (const v of y) e += v * v; e = Math.sqrt(e) || 1; r = y.map(v => v / e); }
    ses.forEach((s, i) => { let d = k[i] / N; if (d > .5) d -= 1; for (let j = 0; j < s.im.length; j++) s.im[j] += d * s.p[j]; });
  }
  /** Seslerin rengini birbirine yaklaştırır: her ses üç bantta, bütün seslerin ortak dengesine doğru yarı yarıya çekilir. */
  function renkEsitle(x, ses) {
    const n = x.length, bol = (f) => { const a = altKes(altKes(x, f), f), y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = a[i]; return y; }, ust = bol(2600), us2 = bol(950), y = new Float32Array(n);
    const en = s => { const a = Math.max(0, Math.round(s.im[s.a])), b = Math.min(n, Math.round(s.im[s.z])); let p = 0, q = 0, r = 0; for (let i = a; i < b; i++) { p += x[i] * x[i]; q += us2[i] * us2[i]; r += ust[i] * ust[i]; } return [Math.log2((q + 1e-12) / (p + 1e-12)) / 2, Math.log2((r + 1e-12) / (p + 1e-12)) / 2]; }, e = ses.map(en), o = [0, 1].map(j => orta(e.map(v => v[j])));
    const kaz = ses.map((s, i) => ({ t: s.im[s.a], u: s.im[s.z], g: [0, 1].map(j => Math.pow(2, Math.max(-1.1, Math.min(1.1, .65 * (o[j] - e[i][j]))))) })).sort((a, b) => a.t - b.t); let j = 0, g1 = kaz[0].g[0], g2 = kaz[0].g[1];
    // yayın ara sıra parlayan hışırtısını sesin kendi ortasına indir: uzun seste kulağa tekrar gibi gelmesin
    const duzle = h => { const H = 160, T = Math.floor(n / H) + 1, v = new Float32Array(T), g = new Float32Array(T).fill(1); for (let t = 0; t < T; t++) { let q = 0; const a = Math.max(0, t * H - 400), b = Math.min(n, t * H + 400); for (let i = a; i < b; i++) q += h[i] * h[i]; v[t] = Math.sqrt(q / Math.max(1, b - a)); } for (const s of ses) { const a = Math.ceil(s.im[s.a] / H), b = Math.floor(s.im[s.z] / H); if (b - a < 4) continue; const m = orta(v.subarray(a, b)); for (let t = a; t < b; t++) g[t] = Math.max(.35, Math.min(1.5, Math.pow(m / (v[t] + 1e-9), .7))); } for (let i = 0; i < n; i++) { const c = i / H, p = c | 0, q = Math.min(T - 1, p + 1); h[i] *= g[p] + (g[q] - g[p]) * (c - p); } };
    const orb = new Float32Array(n), alt = new Float32Array(n); for (let i = 0; i < n; i++) { orb[i] = us2[i] - ust[i]; alt[i] = x[i] - us2[i]; } duzle(ust); duzle(orb);
    for (let i = 0; i < n; i++) { while (j + 1 < kaz.length && i > (kaz[j].u + kaz[j + 1].t) / 2) j++; g1 += .002 * (kaz[j].g[0] - g1); g2 += .002 * (kaz[j].g[1] - g2); y[i] = alt[i] + orb[i] * g1 + ust[i] * g2; } return y;
  }
  /** Sesin parlaklığı: yüksek frekansların payı. */
  function parlak(x, s) { let a = 0, b = 0, y = 0; const i0 = Math.round(s.im[s.ilk]), i1 = Math.round(s.im[s.im.length - 1]); for (let i = i0; i < i1; i++) { y += .3 * (x[i] - y); const h = x[i] - y; a += h * h; b += x[i] * x[i]; } return Math.sqrt(a / (b + 1e-12)) + 1e-3; }

  /** Denetim eğrilerinden (f: Hz, k: yay gücü, yay: yay dönüşleri) gerçek seslerle dalga üretir. */
  function cal(d, bk, o, ilerle) {
    o = Object.assign({ tohum: 9, dogal: 1 }, o); const x = bk.x, U = bk.ses, n = Math.floor(d.f.length * SR / KH), y = new Float32Array(n), hop = SR / KH, r = sans(o.tohum), lf = Float32Array.from(d.f, v => Math.log2(v)), D = d.f.length;
    const yaylar = d.yay.map(t => Math.round(t * SR)).sort((a, b) => a - b); let yi = 0; const kul = new Float32Array(U.length);
    // yay dönüşünün kendi doğuşu kayıttan gelsin diye gücü bir an önden al
    const k = d.k.slice(); for (const t of d.yay) { const a = Math.round(t * KH); for (let j = 0; j < 22 && a + j < D; j++) { let m = 0; for (let q = 0; q <= 22 - j; q++) m = Math.max(m, d.k[Math.min(D - 1, a + j + q)]); k[a + j] = Math.max(k[a + j], m * Math.min(1, .55 + j / 8)); } }
    const oku = (a, i) => { const c = i / hop, p = Math.min(D - 1, c | 0), q = Math.min(D - 1, p + 1); return a[p] + (a[q] - a[p]) * (c - p); };
    const sec = (l, yay, eski, gerek) => { let e = 1e9, b = 0; for (let i = 0; i < U.length; i++) { const u = U[i], f = Math.abs(l - Math.log2(u.hz)) * 12; let c = f * .55 + Math.max(0, f - 3.5) * .9 + (1 - u.q) * 4 + Math.min(1.6, Math.max(0, Math.log2(gerek / u.sure))) * .7 + u.aykiri * .8 + r() * .45 + kul[i] * .8; if (yay && !u.yay) c += .5; if (!yay && i === eski) c -= .3; if (c < e) { e = c; b = i; } } for (let i = 0; i < kul.length; i++) kul[i] *= .7; kul[b] += 1; return b; };
    const gerekSure = t => { const a = Math.min(D - 1, Math.round(t / hop + 8)), l0 = lf[a]; let j = a; while (j < D && k[j] > 1e-3 && Math.abs(lf[j] - l0) < .05) j++; return Math.max(.1, (j - a) / KH + .04); };
    // okuma başı: seçilmiş sesin içinde doğal hızla ileri geri gezer
    const bas = (b, yay) => { const u = U[b], L = u.z - u.a, a = u.a + Math.round(L * .05), z = u.z - Math.round(L * .05), at = yay && u.yay && u.a - u.ilk < u.hz * .06; return { b, u, a, z, j: at ? 0 : a + r() * (z - a) * .4, tur: 0, yon: 1, g: 0, dg: 1, atak: at }; };
    let kafa = [], t = -1, sus = true, gl = 0; const W = 16;
    for (let i = 0; i < D; i++) if (k[i] > 1e-3) { t = Math.max(0, i * hop); break; } if (t < 0) return y;
    while (t < n - 2) {
      const kv = oku(k, t), kd = oku(d.k, t); if (kv < 1e-3) { sus = true; kafa = []; const c = Math.ceil(t / hop); let i = c; while (i < D && k[i] < 1e-3) i++; if (i >= D) break; t = Math.max(t + 1, i * hop); continue; }
      let l = oku(lf, t); while (yi < yaylar.length && yaylar[yi] < t - SR * .03) yi++; const yay = sus || (yi < yaylar.length && yaylar[yi] <= t); if (yi < yaylar.length && yaylar[yi] <= t) yi++;
      const c = kafa.length ? kafa[kafa.length - 1] : null, ll = oku(lf, Math.min(n - 1, t + SR * .012)); let yeni = -1;
      if (!c || yay) yeni = sec(oku(lf, Math.min(n - 1, t + SR * .05)), yay, c ? c.b : -1, gerekSure(t)); else { const f = Math.abs(ll - Math.log2(c.u.hz)) * 12; if (f > .75) { const b = sec(ll, false, c.b, gerekSure(t)), g = Math.abs(ll - Math.log2(U[b].hz)) * 12; if (b !== c.b && g < f - .45) yeni = b; } }
      let uzun = false; if (yeni < 0 && c && c.tur >= 1 && c.dg === 0) { const g = gerekSure(t); if (g > .22) { const b = sec(ll, false, -1, g); if (b !== c.b && Math.abs(Math.log2(U[b].hz / c.u.hz)) * 12 < 3.2) { yeni = b; uzun = true; } } c.tur = 0; }
      if (yeni >= 0) { const h = bas(yeni, yay), sr = yay ? .014 : uzun ? .11 : .034; h.dg = 1 / (sr * SR); if (!c) { h.g = sus ? .999 : 0; } for (const q of kafa) q.dg = -1 / ((yay ? .022 : sr) * SR); kafa.push(h); }
      sus = false;
      // titreşim boyu: istenen perde × sesin kendi küçük dalgalanması
      const u = kafa[kafa.length - 1], ju = Math.min(u.u.im.length - 1, Math.max(0, Math.round(u.j))), ds = u.j >= u.u.ilk ? Math.max(-.022, Math.min(.022, Math.log2(SR / u.u.p[ju] / u.u.hz))) * o.dogal : 0; gl += (ds - gl) * .25; const P = SR / Math.pow(2, l + gl);
      for (const h of kafa) {
        const v = h.u, j = Math.max(0, Math.min(v.im.length - 1, Math.round(h.j))), p = v.p[j], m = v.im[j], H = p, e = h.j < v.ilk ? v.duz : Math.pow(v.duz, .35) * Math.pow(Math.max(v.e[j], v.duz * .25), .65), g = Math.sin(Math.PI / 2 * Math.min(1, Math.max(0, h.g))) * (h.atak ? kv : kd) * .1 / e * Math.sqrt(P / p);
        const i0 = Math.max(0, Math.ceil(t - H)), i1 = Math.min(n - 1, Math.floor(t + H)), kc = Math.PI / H;
        for (let i = i0; i <= i1; i++) { const z = m + i - t, a = Math.floor(z), q = z - a; if (a < 1 || a + 2 >= x.length) continue; const A = x[a - 1], B = x[a], C = x[a + 1], E = x[a + 2], s = B + .5 * q * (C - A + q * (2 * A - 5 * B + 4 * C - E + q * (3 * (B - C) + E - A))); y[i] += g * (.5 + .5 * Math.cos((i - t) * kc)) * s; }
        // doğal hızla ilerle; sabit bölgenin ucunda dön
        const ad = P / p; h.j += h.j < v.ilk ? ad : ad * h.yon; if (h.j >= v.ilk) { if (h.yon > 0 && (h.j > h.z || (h.z - h.a > 40 && h.j > h.a + (h.z - h.a) * .55 && r() < .004))) { h.j = Math.min(h.j, h.z); h.yon = -1; h.tur++; } else if (h.yon < 0 && (h.j < h.a || (h.j < h.a + (h.z - h.a) * .45 && r() < .004))) { h.j = Math.max(h.j, h.a); h.yon = 1; h.tur++; } }
        h.g += h.dg * P; if (h.g > 1) { h.g = 1; h.dg = 0; }
      }
      kafa = kafa.filter((h, i) => h.g > 0 || i === kafa.length - 1); t += P; if (ilerle && r() < .002) ilerle(.7 * t / n);
    }
    return y;
  }

  /** Bankayı tek dosyaya yazar: başlık (JSON) + işaretler + 16 bit ses. Yalnız kullanılan bölümler saklanır. */
  function yaz(bk, ad) {
    const pay = Math.round(SR * .02), bol = []; bk.ses.map((s, i) => [Math.max(0, Math.floor(s.im[0] - s.p[0] - pay)), Math.min(bk.x.length, Math.ceil(s.im[s.im.length - 1] + s.p[s.p.length - 1] + pay)), i]).sort((a, b) => a[0] - b[0]).forEach(v => { const c = bol[bol.length - 1]; if (c && v[0] <= c[1]) { c[1] = Math.max(c[1], v[1]); c[2].push(v[2]); } else bol.push([v[0], v[1], [v[2]]]); });
    let n = 0, tepe = 0; const yer = new Float64Array(bk.ses.length); for (const b of bol) { for (const i of b[2]) yer[i] = n - b[0]; n += b[1] - b[0]; for (let i = b[0]; i < b[1]; i++) tepe = Math.max(tepe, Math.abs(bk.x[i])); }
    const olc = 32000 / tepe, h = JSON.stringify({ ad, sr: SR, n, olc, ses: bk.ses.map(s => ({ hz: +s.hz.toFixed(3), sure: +s.sure.toFixed(3), q: +s.q.toFixed(3), yay: s.yay, ilk: s.ilk, a: s.a, z: s.z, aykiri: +s.aykiri.toFixed(3), duz: s.duz, m: s.im.length })) }), hb = new TextEncoder().encode(h), hl = Math.ceil(hb.length / 8) * 8, M = bk.ses.reduce((a, s) => a + s.im.length, 0);
    const buf = new ArrayBuffer(8 + hl + M * 8 + n * 2), u = new Uint8Array(buf); new DataView(buf).setUint32(0, hl, true); u.fill(32, 8, 8 + hl); u.set(hb, 8); const I = new Float32Array(buf, 8 + hl, M), E = new Float32Array(buf, 8 + hl + M * 4, M), X = new Int16Array(buf, 8 + hl + M * 8, n); let m = 0, p = 0;
    bk.ses.forEach((s, i) => { for (let j = 0; j < s.im.length; j++) { I[m] = s.im[j] + yer[i]; E[m++] = s.e[j]; } }); for (const b of bol) for (let i = b[0]; i < b[1]; i++) X[p++] = Math.round(bk.x[i] * olc); return buf;
  }
  function oku(buf) {
    const hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), M = h.ses.reduce((a, s) => a + s.m, 0), I = new Float32Array(buf, 8 + hl, M), E = new Float32Array(buf, 8 + hl + M * 4, M), X = new Int16Array(buf, 8 + hl + M * 8, h.n), x = new Float32Array(h.n); for (let i = 0; i < h.n; i++) x[i] = X[i] / h.olc; let m = 0;
    return { ad: h.ad, x, ses: h.ses.map(s => { const N = s.m, im = Float64Array.from(I.subarray(m, m + N)), p = new Float32Array(N); for (let j = 0; j < N; j++) p[j] = j === 0 ? im[1] - im[0] : j === N - 1 ? im[j] - im[j - 1] : (im[j + 1] - im[j - 1]) / 2; const r = Object.assign({}, s, { im, p, e: E.slice(m, m + N) }); m += N; return r; }) };
  }

  const Ornek = { hazirla, cal, temizle, yaz, oku, SR };
  if (typeof module !== 'undefined' && module.exports) module.exports = Ornek; kok.Ornek = Ornek;
})(typeof globalThis !== 'undefined' ? globalThis : self);
