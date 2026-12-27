/* Var olan eserlerden öğrenen ezgi kurucu.
   Güfteye hece ve usulce en çok benzeyen eser ritmin kalıbını, aynı makamdan başka bir eser seyri (nereden başlayıp
   nereye çıktığını, mısraların nerede kaldığını) verir. Perdeler o makamın bütün mısralarından öğrenilen yürüyüşle seçilir. */
(function (kok) {
  'use strict';
  const M = kok.Makam || (typeof require !== 'undefined' ? require('./makam.js') : null), HARF = 'CDEFGAB';
  const sans = t => { let a = (t * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
  const yer = p => p.oktav * 7 + HARF.indexOf(p.h);       // portedeki yer: basamak farkı bununla ölçülür
  const AYAR = { isi: .85, genis: 1.45, sinif: .8 };
  let K = null;

  /** Kütüphaneyi açar: eserler → mısralar → notalar { p: perde, d: süre (sekizlik), f: 0 uzama, 1 hece başı, 2 kelimenin son hecesi }. */
  function kitap() {
    if (K) return K; const v = kok.EZGILER || (typeof require !== 'undefined' ? require('./ezgiler.js') : null); if (!v) return K = { perde: [], eser: [] };
    const h = new Map([...v.harf].map((c, i) => [c, i])), N = v.harf.length, perde = v.perde.split(' ').map(ad => ad === 'Es' ? null : Object.assign({ ad }, M.perde(ad)));
    const misra = m => { const n = []; for (let i = 2; i < m.length; i += 2) { const q = h.get(m[i + 1]); n.push({ p: perde[h.get(m[i])], d: v.sure[(q / 3) | 0], f: q % 3 }); } return bitir(v.bas[h.get(m[0]) * N + h.get(m[1])], n); };
    K = { perde, eser: v.eser.map((s, no) => { const f = s.split('|'), [a, b] = f[6].split('/').map(Number); return { no, ad: f[0], best: f[1], mad: f[2], mk: f[3], uad: f[4], usul: f[5], n: a, p: b, B: a * 8 / b, form: f[7], tempo: +f[8], misra: f.slice(9).map(misra) }; }) };
    for (const e of K.eser) e.kisa = e.misra.flatMap(m => bolun(m, e.B)); return K;
  }
  const bitir = (bas, n) => { let S = 0, T = 0, k = 0, ses = 0; for (const x of n) { if (x.f) S++; T += x.d; if (x.p) ses++; if (x.d < .5 || (x.d * 4) % 1) k++; } return { bas, n, S, T, ince: k, ses }; };
  /** İki mısrası bitişik yazılmış uzun satırı ortasındaki duraktan ayırır (8+8, 7+7, 8+7). */
  function bolun(m, B) {
    if (m.S < 13) return [m]; const o = m.S / 2; let s = 0, t = m.bas, en = null, sure = 0;
    for (let i = 0; i < m.n.length; i++) { const x = m.n[i]; if (x.f) { if (s && Math.abs(s - o) <= 1.01 && once === 2) { const c = sure + (t % B < .01 ? 1.5 : 0) - Math.abs(s - o); if (sure >= 2 && (!en || c > en.c)) en = { c, i, t }; } s++; sure = 0; var once = x.f; } sure += x.d; t += x.d; }
    return en ? [bitir(m.bas, m.n.slice(0, en.i)), bitir(en.t % B, m.n.slice(en.i))] : [m];
  }

  // ---- genel alışkanlıklar: hangi süreden sonra kaç basamak gidilir ----
  let G = null;
  const sinif = (d, f) => (d <= .5 ? 0 : d <= 1 ? 1 : d <= 2 ? 2 : 3) * 2 + (f ? 1 : 0);
  function genel() {
    if (G) return G; const ad = new Float64Array(15).fill(.5), sf = Array.from({ length: 8 }, () => new Float64Array(8).fill(1)); for (const e of kitap().eser) for (const m of e.misra) { let o = null, od = 0; for (const x of m.n) { if (!x.p) continue; if (o) { const d = Math.max(-7, Math.min(7, yer(x.p) - yer(o))); ad[d + 7]++; sf[sinif(od, x.f)][Math.abs(d)]++; } o = x.p; od = x.d; } }
    const t = ad.reduce((a, b) => a + b, 0), top = new Float64Array(8); for (const s of sf) for (let i = 0; i < 8; i++) top[i] += s[i]; const T = top.reduce((a, b) => a + b, 0); return G = { adim: ad.map(x => x / t), sinif: sf.map(s => { const k = s.reduce((a, b) => a + b, 0); return s.map((x, i) => Math.log(x / k / (top[i] / T))); }) };
  }
  /** İki makamın benzerliği: seslerin süre dağılımı, karar aynıysa tam. */
  let dag = null;
  function dagilim() { if (dag) return dag; dag = new Map(); for (const e of kitap().eser) { if (!e.mk) continue; let h = dag.get(e.mk); if (!h) dag.set(e.mk, h = new Float64Array(160)); for (const m of e.misra) for (const x of m.n) if (x.p) h[x.p.koma + 60] += x.d; } for (const h of dag.values()) { const t = Math.hypot(...h) || 1; for (let i = 0; i < h.length; i++) h[i] /= t; } return dag; }
  function benzerlik(a, b) { if (a === b) return 1; const d = dagilim(), x = d.get(a), y = d.get(b), A = M.by[a], B = M.by[b]; if (!A || !B || !y) return 0; let s = 0; if (x) for (let i = 0; i < 160; i++) s += x[i] * y[i]; else { const ks = new Set(A.dizi.map(p => p.koma)); s = B.dizi.filter(p => ks.has(p.koma)).length / Math.max(A.dizi.length, B.dizi.length); } return s * (A.karar.koma === B.karar.koma ? 1 : .35); }

  // ---- makamın yürüyüşü ----
  const modeller = new Map();
  function model(mk) {
    if (modeller.has(mk.id)) return modeller.get(mk.id); const g = genel(), say = new Map(); let top = 0, mis = 0, es = 0;
    for (const e of kitap().eser) if (e.mk === mk.id) { es++; for (const m of e.misra) { mis++; for (const x of m.n) if (x.p) { say.set(x.p.ad, (say.get(x.p.ad) || 0) + x.d); top += x.d; } } }
    // perde dağarcığı: dizi + ek perdeler + eserlerde gerçekten kullanılanlar
    const V = [], ekle = p => { if (!V.some(q => q.koma === p.koma && q.h === p.h && q.oktav === p.oktav)) V.push(p); }; mk.dizi.forEach(ekle); if (mk.yeden) ekle(mk.yeden); for (const p of mk.ek || []) if (top < 400 || kitap().perde.some(q => q && q.koma === p.koma && q.h === p.h && (say.get(q.ad) || 0) > top * .002)) ekle(p); for (const [ad, n] of say) if (n > top * .004) ekle(kitap().perde.find(p => p && p.ad === ad)); V.sort((a, b) => a.koma - b.koma || yer(a) - yer(b));
    const n = V.length, BOS = n, SON = n, W = n + 1, bul = new Map(); kitap().perde.forEach(p => { if (p) bul.set(p.ad, V.findIndex(q => q.koma === p.koma && q.h === p.h && q.oktav === p.oktav)); });
    const c1 = new Float64Array(W), c2 = new Float64Array(W * W), c3 = new Float64Array(W * W * W), uz = new Float64Array(n).fill(.4), kis = new Float64Array(n).fill(.4), bit = new Float64Array(n), bas = new Float64Array(n);
    for (const e of kitap().eser) {
      if (!e.mk) continue; const b = benzerlik(mk.id, e.mk); if (b < .55) continue; const w = e.mk === mk.id ? 1 : .22 * Math.pow(b, 4);
      for (const m of e.misra) { let a = BOS, o = BOS, ilk = true; for (const x of m.n) { if (!x.p) continue; const c = bul.get(x.p.ad); if (c < 0) { a = o = -1; continue; } if (o >= 0) { c1[c] += w; c2[o * W + c] += w; if (a >= 0) c3[(a * W + o) * W + c] += w; } if (x.d >= 2) uz[c] += w; else kis[c] += w; if (ilk) { bas[c] += w; ilk = false; } a = o; o = c; } if (o >= 0 && o < n) { c2[o * W + SON] += w; if (a >= 0) c3[(a * W + o) * W + SON] += w; bit[o] += w; } }
    }
    const u = new Float64Array(n); { let t = 0; for (let i = 0; i < n; i++) { u[i] = c1[i] + (V[i].koma >= mk.dizi[0].koma && mk.dizi.includes(V[i]) ? .6 : .05); t += u[i]; } for (let i = 0; i < n; i++) u[i] /= t; }
    // geri çekilmeli olasılıklar (Witten–Bell): az görülen yerde genel basamak alışkanlığına yaslanır
    const p2 = new Float64Array(W * W), p3 = new Float64Array(W * W * W);
    for (let b = 0; b < W; b++) { const t0 = new Float64Array(W); let s = 0; for (let c = 0; c < n; c++) { t0[c] = u[c] * (b === BOS ? 1 : g.adim[Math.max(-7, Math.min(7, yer(V[c]) - yer(V[b]))) + 7] * 6 + .002); s += t0[c]; } for (let c = 0; c < n; c++) t0[c] *= .95 / s; t0[SON] = .05; let N = 0, T = 0; for (let c = 0; c < W; c++) { const v = c2[b * W + c]; N += v; if (v > .5) T++; } T = Math.max(2, T) * 1.2; for (let c = 0; c < W; c++) p2[b * W + c] = (c2[b * W + c] + T * t0[c]) / (N + T); }
    for (let a = 0; a < W; a++) for (let b = 0; b < W; b++) { const i = (a * W + b) * W; let N = 0, T = 0; for (let c = 0; c < W; c++) { const v = c3[i + c]; N += v; if (v > .5) T++; } T = Math.max(1, T) * 1.3; for (let c = 0; c < W; c++) p3[i + c] = Math.log((c3[i + c] + T * p2[b * W + c]) / (N + T) + 1e-9); }
    const su = uz.reduce((a, b) => a + b, 0), sk = kis.reduce((a, b) => a + b, 0), r = { V, n, W, BOS, SON, p2, p3, bul, uzun: Float64Array.from(uz, (x, i) => Math.max(-1.6, Math.min(1.6, Math.log(x / su / (kis[i] / sk))))), y: V.map(yer), karar: V.findIndex(p => p.koma === mk.karar.koma && p.h === mk.karar.h), eser: es, misra: mis, bit, bas }; modeller.set(mk.id, r); return r;
  }

  /** Nota çıkarırken: bir perdeden ötekine geçmek bu makamın eserlerinde alışılmadıksa bedeli artar. mer: basamaklar. */
  function yuru(mk, mer, kat) {
    const md = model(mk), S = mer.length, y = new Float64Array(S * S), ix = mer.map(p => md.V.findIndex(q => q.koma === p.nota && q.h === p.h)); if (md.misra < 25) return y;
    for (let a = 0; a < S; a++) { if (ix[a] < 0) continue; let t = 0; const v = new Float64Array(S); for (let b = 0; b < S; b++) if (b !== a) { v[b] = ix[b] >= 0 ? md.p2[ix[a] * md.W + ix[b]] : 1e-3; t += v[b]; } for (let b = 0; b < S; b++) if (b !== a) y[a * S + b] = kat * Math.max(-1.2, Math.min(2.6, -Math.log(v[b] / t + 1e-4) - 1.6)); }
    return y;
  }

  // ---- benzer eserler ----
  const FORM = f => /lâhî|Nefes|Tev|Tekb|Salâ|Şuğul|Durak|Mersiye|Tesbih/.test(f) ? 0 : /Türk|Şarkı|türk|Koşma/.test(f) ? .45 : .8;
  /** Kalıp: güftenin hecelerine ve usulüne en çok uyan ardışık mısralar. */
  function kaliplar(kt, mk, u) {
    const N = kt.length, B = u.n * 8 / u.p, o = [];
    for (const e of kitap().eser) {
      const ayni = e.usul === u.id; if (!ayni && !(e.B === B && e.p === u.p && B >= 6)) continue; const L = e.kisa, b = benzerlik(mk.id, e.mk);
      for (let w = 0; w < L.length; w++) {
        let c = 0; for (let j = 0; j < N && c < 9; j++) { const m = L[(w + j) % L.length], f = Math.abs(m.S - kt[j].hece.length); c += f * (m.S > kt[j].hece.length ? .55 : .7) + (f > 4 ? 6 : 0) + Math.max(0, m.ses / m.S - 1.75) * 1.1 + m.ince * .7 + (w + j >= L.length ? .12 : 0) + Math.max(0, m.T / kt[j].hece.length - 3) * .3; } c = c / N;
        if (c < 3) o.push({ e, w, c: c + (ayni ? 0 : 1.2) + FORM(e.form) * .5 + (1 - b) * .45 + (w ? .1 : 0) });
      }
    }
    return o.sort((a, b) => a.c - b.c);
  }
  /** Seyir: aynı makamdan, mısra sayısı ve boyu yakın eserler. */
  function seyirler(kt, mk) {
    const N = kt.length, o = []; for (const e of kitap().eser) { const b = benzerlik(mk.id, e.mk); if (b < .72) continue; const L = e.kisa; if (L.length < Math.min(2, N)) continue; let c = 0; for (let j = 0; j < N; j++) c += Math.abs(L[j % L.length].S - kt[j].hece.length) * .07; o.push({ e, w: 0, c: c / N + (1 - b) * 5 + Math.max(0, N - L.length) * .12 + FORM(e.form) * .35 }); } return o.sort((a, b) => a.c - b.c);
  }
  const sec = (l, r, en) => { const a = l.slice(0, en), t = a.length && a[0].c, w = a.map(x => Math.exp(-(x.c - t) * 2)); let s = r() * w.reduce((p, q) => p + q, 0); for (let i = 0; i < a.length; i++) { s -= w[i]; if (s <= 0) return a[i]; } return a[a.length - 1]; };

  // ---- ritmi güfteye uydurma ----
  /** Kalıp mısrayı S heceye uydurur: fazla heceyi öncekine bağlar, eksik heceyi uzayan sesten açar. */
  function uydur(m, S, B) {
    const n = m.n.map(x => ({ p: x.p, d: x.d, f: x.f ? 1 : 0, son: x.f === 2 })), bul = () => { const y = []; let t = m.bas; n.forEach((x, i) => { x.t = t; if (x.f) y.push(i); t += x.d; }); return y; }, guc = t => { const q = ((t % B) + B) % B; return q < .01 ? 0 : Math.abs(q % 2) < .01 ? .4 : Math.abs(q % 1) < .01 ? 1 : 1.8; };
    let y = bul(); while (y.length > S) { let e = null; for (let k = 1; k < y.length - 1; k++) { const x = n[y[k]], c = -guc(x.t) + x.d * .5 + (x.son ? .3 : 0) + (y[k] - y[k - 1]) * .2; if (!e || c < e.c) e = { c, i: y[k] }; } if (!e) return null; n[e.i].f = 0; y = bul(); }
    while (y.length < S) {
      let e = null; for (let i = y[0] + 1; i < n.length; i++) { const x = n[i]; if (x.f || !x.p || x.d < .5) continue; const c = guc(x.t) - x.d * .5 + (i > y[y.length - 1] ? 1 : 0); if (!e || c < e.c) e = { c, i }; }
      if (e) n[e.i].f = 1; else { let k = -1; for (let i = 0; i < n.length; i++) if (n[i].p && n[i].d >= 2 && (k < 0 || n[i].d > n[k].d)) k = i; if (k < 0) for (let i = 0; i < n.length; i++) if (n[i].p && n[i].d >= 1 && (k < 0 || n[i].d > n[k].d)) k = i; if (k < 0) return null; const x = n[k], a = x.d >= 2 ? Math.max(1, Math.floor(x.d / 2)) : x.d / 2; n.splice(k + 1, 0, { p: x.p, d: x.d - a, f: 1 }); x.d = a; } y = bul();
    }
    return n;
  }
  const agir = s => (/[âîû]/i.test(s) ? 1 : 0) + (/[aeıioöuüâîû]$/i.test(s) ? 0 : 1);
  /** Hecelerin ritme oturması: kelime ortasında es ya da çok uzun ses istenmez, uzun hece uzun sese gelsin. */
  function vezin(n, h) { let c = 0, k = -1; const s = h.map(() => 0), es = h.map(() => false); for (const x of n) { if (x.f) k++; if (k < 0) continue; if (x.p) s[k] += x.d; else es[k] = true; } const o = s.slice().sort((a, b) => a - b)[s.length >> 1]; h.forEach((x, i) => { if (i === h.length - 1) return; if (es[i] && !x.son) c += 1.2; if (s[i] >= o * 2 && !x.son) c += .35; c += s[i] <= o * .6 && agir(x.s) > 1 ? .25 : 0; if (s[i] > o * 1.4 && !agir(x.s) && !x.son) c += .15; }); return c / h.length; }

  // ---- perdeleri örme ----
  /** Örnek mısranın seyri: mısranın her anında bulunduğu yükseklik. */
  function cizgi(m) { const o = []; let t = 0; for (const x of m.n) { if (x.p) o.push([(t + x.d / 2) / m.T, yer(x.p), x.d]); t += x.d; } return q => { let a = 0, b = 0; for (const [x, y, d] of o) { const w = d * Math.exp(-(((x - q) / .09) ** 2)) + 1e-9; a += w * y; b += w; } return a / b; }; }
  const sonSes = m => { for (let i = m.n.length - 1; i >= 0; i--) if (m.n[i].p) return m.n[i].p; return null; };
  const kabul = (o, r) => { let m = -Infinity; for (const v of o) if (v > m) m = v; let t = 0; for (const v of o) t += Math.exp(v - m); let s = r() * t; for (let i = 0; i < o.length; i++) { s -= Math.exp(o[i] - m); if (s <= 0) return i; } return o.length - 1; };
  /** Yuvalara (süreleri belli notalar) perde örer. hedef(q): seyir, z: son perde, sabit: önceden belli perdeler. */
  function or(md, yv, hedef, z, o, r) {
    const { n, W, BOS, SON, p3 } = md, T = yv.length, g = genel(), D = o.isi, F = []; if (!T) return null;
    const ek = yv.map((x, t) => { const h = hedef(x.q), gs = o.genis(x.q), is = 1 / (2 * gs * gs), v = new Float64Array(n); for (let c = 0; c < n; c++) { v[c] = -((md.y[c] - h) ** 2) * is + (x.d >= 2 ? .55 * md.uzun[c] : 0); if (x.sabit !== undefined && c !== x.sabit) v[c] = -1e6; if (t === T - 1 && c !== z) v[c] = -1e6; } return v; });
    let a = new Float64Array(W * W).fill(-1e9); for (let c = 0; c < n; c++) a[BOS * W + c] = (p3[(BOS * W + BOS) * W + c] + ek[0][c]) / D; F.push(a);
    for (let t = 1; t < T; t++) { const y = new Float64Array(W * W).fill(-1e9), s = g.sinif[sinif(yv[t - 1].d, yv[t].f)]; for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) { if (ek[t][c] < -1e5) continue; const e = ek[t][c] + AYAR.sinif * s[Math.min(7, Math.abs(md.y[c] - md.y[b]))]; let m = -Infinity; const L = []; for (let q = 0; q < W; q++) { const v = a[q * W + b]; if (v < -1e8) continue; const w = v + (p3[(q * W + b) * W + c] + e) / D; L.push(w); if (w > m) m = w; } if (!L.length) continue; let k = 0; for (const w of L) k += Math.exp(w - m); y[b * W + c] = m + Math.log(k); } F.push(a = y); }
    const s = new Int32Array(T); { const l = []; const ix = []; for (let b = 0; b < W; b++) for (let c = 0; c < n; c++) if (a[b * W + c] > -1e8) { l.push(a[b * W + c] + p3[(b * W + c) * W + SON] / D); ix.push([b, c]); } if (!l.length) return null; const k = ix[kabul(l, r)]; s[T - 1] = k[1]; if (T > 1) s[T - 2] = k[0]; }
    for (let t = T - 1; t >= 2; t--) { const l = [], ix = []; for (let q = 0; q < W; q++) { const v = F[t - 1][q * W + s[t - 1]]; if (v < -1e8) continue; l.push(v + p3[(q * W + s[t - 1]) * W + s[t]] / D); ix.push(q); } s[t - 2] = ix[kabul(l, r)]; }
    let puan = 0; for (let t = 0; t < T; t++) puan += p3[((t > 1 ? s[t - 2] : BOS) * W + (t ? s[t - 1] : BOS)) * W + s[t]]; return { s: Array.from(s), puan: puan / T };
  }
  /** İki mısranın ezgi benzerliği (0–1). */
  function es(a, b) { const x = a.n.filter(q => q.p).map(q => q.p.koma), y = b.n.filter(q => q.p).map(q => q.p.koma), D = new Uint16Array(y.length + 1).map((_, i) => i); for (let i = 1; i <= x.length; i++) { let c = D[0]; D[0] = i; for (let j = 1; j <= y.length; j++) { const t = D[j]; D[j] = Math.min(D[j] + 1, D[j - 1] + 1, c + (x[i - 1] === y[j - 1] ? 0 : 1)); c = t; } } return 1 - D[y.length] / Math.max(1, x.length, y.length); }
  /** İki mısranın başından ve sonundan ortak giden bölümünün payı. */
  function ortak(a, b) { const x = a.n.filter(q => q.p).map(q => q.p.koma), y = b.n.filter(q => q.p).map(q => q.p.koma), L = Math.min(x.length, y.length); let p = 0, s = 0; while (p < L && x[p] === y[p]) p++; while (s < L && x[x.length - 1 - s] === y[y.length - 1 - s]) s++; return [p / y.length, s / y.length]; }
  /** Kurulan mısranın kütüphanedeki bir mısrayla en uzun ortak dizisi; aynısını kopyalamamak için. */
  function kopya(k, mk) { let en = 0; for (const e of kitap().eser) { if (e.mk !== mk.id) continue; for (const m of e.misra) { const y = m.ks || (m.ks = Int16Array.from(m.n.filter(x => x.p), x => x.p.koma)); for (let i = 0; i + en < k.length; i++) for (let j = 0; j + en < y.length; j++) { if (k[i] !== y[j]) continue; let q = 1; while (i + q < k.length && j + q < y.length && k[i + q] === y[j + q]) q++; if (q > en) en = q; } } } return en; }

  /** Güfte (Beste.gufteOku'dan bir kıta) → { notalar: [{ b, u, p, hece }], ornek }. Aynı tohum aynı ezgiyi verir. Uygun örnek yoksa null. */
  function kur(kt, mk, u, tohum) {
    if (!u.n) return null; const r = sans(tohum || 1), B = u.n * 8 / u.p, md = model(mk), N = kt.length, kl = kaliplar(kt, mk, u); if (!kl.length || kl[0].c > 2.6 || md.karar < 0) return null; for (let i = 0; i < 3; i++) r();
    // ritim: en iyi kalıplar arasından hecelerin en iyi oturduğu
    const ad = []; const gor = new Map(); for (const k of kl) { const s = gor.get(k.e.no) || 0; if (s > 1) continue; gor.set(k.e.no, s + 1); const L = k.e.kisa, y = kt.map((m, j) => uydur(L[(k.w + j) % L.length], m.hece.length, B)); if (y.some(q => !q)) continue; ad.push(Object.assign({ y }, k, { c: k.c + 1.6 * y.reduce((a, q, j) => a + vezin(q, kt[j].hece), 0) / N })); if (ad.length > 28) break; } if (!ad.length) return null; ad.sort((a, b) => a.c - b.c); const kal = sec(ad, r, 9);
    const sy = seyirler(kt, mk).filter(x => x.e.no !== kal.e.no), sey = sy.length ? sec(sy, r, 8) : kal, SL = sey.e.kisa, ornek = j => SL[j % SL.length];
    const out = [], ezgi = []; let b = kal.e.kisa[kal.w % kal.e.kisa.length].bas;
    kt.forEach((m, j) => {
      const L = kal.e.kisa, kb = L[(kal.w + j) % L.length], nn = kal.y[j], om = ornek(j), son = j === N - 1, h0 = cizgi(om);
      // mısra başını ölçüdeki yerine getir: araya giren boşluğu önceki sesle doldur ya da kısalt
      if (j) { let g = (((kb.bas - b) % B) + B) % B; const s = out[out.length - 1]; if (g > .01) { const fazla = B - g; if (s && s.u - fazla >= 1.5 && s.b + s.u > b - .01) { s.u -= fazla; b -= fazla; } else { if (s && g <= 3) s.u = Math.min(s.u + g, s.u + 3); b += g; } } }
      let T = 0; for (const x of nn) T += x.d; const yv = []; let t = 0, k = -1; for (const x of nn) { if (x.f) k++; if (x.p) yv.push({ d: x.d, f: x.f, q: (t + x.d / 2) / T, t, h: k }); t += x.d; }
      // son perde: örnekteki kalış; son mısra kararda biter
      let z = md.karar; if (!son) { const p = sonSes(om), i = p ? md.bul.get(p.ad) : -1; z = i >= 0 ? i : p ? md.y.reduce((a, y, q) => Math.abs(y - yer(p)) < Math.abs(md.y[a] - yer(p)) ? q : a, 0) : md.karar; }
      // tekrar: örnekte bu mısra öncekilerden birine bütünüyle, başıyla ya da sonuyla benziyorsa burada da benzesin
      let hedef = h0, gen = () => AYAR.genis, ayni = null; const cz = e => q => { let a = 0, w = 0; for (const [x, y] of e.c) { const g = Math.exp(-(((x - q) / .03) ** 2)) + 1e-9; a += g * y; w += g; } return a / w; };
      if (j >= SL.length) ayni = ezgi[j % SL.length]; else for (let i = 0; i < j && !ayni; i++) if (es(ornek(i), om) > .78) ayni = ezgi[i];
      if (ayni) { hedef = cz(ayni); gen = () => .42; }
      else { let e = null; for (let i = 0; i < j; i++) { const [on, ar] = ortak(ornek(i), om); if (ezgi[i] && Math.max(on, ar) > .3 && (!e || Math.max(on, ar) > Math.max(e.on, e.ar))) e = { on, ar, z: ezgi[i] }; } if (e) { const c = cz(e.z), on = e.on > .3 ? e.on : 0, ar = e.ar > .3 ? 1 - e.ar : 2; hedef = q => q < on || q > ar ? c(q) : h0(q); gen = q => q < on || q > ar ? .42 : AYAR.genis; } }
      let iyi = null; for (let d = 0; d < 7; d++) { const e = or(md, yv, hedef, z, { genis: gen, isi: AYAR.isi }, r); if (!e) continue; const kp = ayni ? 0 : kopya(e.s.map(i => md.V[i].koma), mk), c = e.puan - Math.max(0, kp - Math.max(7, yv.length * .5)) * .5 + (r() - .5) * .25; if (!iyi || c > iyi.p) iyi = { e, p: c }; } if (!iyi) { iyi = { e: or(md, yv, h0, z, { genis: () => 4, isi: 1 }, r) }; if (!iyi.e) return; }
      const s = iyi.e.s; ezgi.push({ c: yv.map((x, i) => [x.q, md.y[s[i]]]), s }); let oh = -1; yv.forEach((x, i) => { const y = { b: b + x.t, u: x.d, p: md.V[s[i]] }; if (x.f && x.h !== oh) { const h = m.hece[x.h]; if (h) y.hece = h.s + (h.son ? '' : '-'); oh = x.h; } out.push(y); }); b += T;
    });
    if (!out.length) return null; const s = out[out.length - 1], bit = Math.ceil((s.b + Math.max(s.u, 2) - .01) / B) * B; s.u = Math.min(bit - s.b, Math.max(s.u, Math.min(B, 4)));
    const kun = e => ({ no: e.no, ad: e.ad, best: e.best, mad: e.mad, uad: e.uad, form: e.form }); return { notalar: birles(out), ornek: { kalip: kun(kal.e), seyir: kun(sey.e), eser: md.eser, misra: md.misra, tempo: kal.e.tempo } };
  }
  /** Aynı hecede peş peşe gelen aynı perdeyi tek sese bağlar. */
  function birles(n) { const o = []; for (const x of n) { const s = o[o.length - 1]; if (s && !x.hece && s.p === x.p && Math.abs(s.b + s.u - x.b) < .01 && [1, 1.5, 2, 3, 4, 6, 8].includes(s.u + x.u)) s.u += x.u; else o.push(Object.assign({}, x)); } return o; }

  /** Çıkan ya da yazılan ezgiye en çok benzeyen eserler. ks: perdeler (koma, sırayla). Eserin mısraları ezginin içinde sırayla
      aranır; mısra başlarında tekrarlar için yer değiştirilebilir. Rastlantıyı ayıklamak için her makamda beklenen benzerlik düşülür. → [{ e, oran, yer }] */
  function benzer(ks, mk) {
    const q = ks.filter((k, i) => !i || k !== ks[i - 1]), n = q.length, o = []; if (n < 12) return o; const Q = Int16Array.from(q), H = new Float32Array(n + 1);
    for (const e of kitap().eser) {
      const m2 = M.by[e.mk]; if (!m2 || m2.karar.koma !== mk.karar.koma) continue; let boy = 0, en = 0; H.fill(0);
      for (const m of e.misra) {
        const y = []; for (const x of m.n) if (x.p && x.p.koma !== y[y.length - 1]) y.push(x.p.koma); if (y.length < 5) continue; boy += y.length; let mx = 0; for (let j = 0; j <= n; j++) if (H[j] > mx) mx = H[j]; mx -= 5; for (let j = 0; j <= n; j++) if (H[j] < mx) H[j] = mx;
        for (const k of y) { let c = H[0]; H[0] = Math.max(0, H[0] - .8); for (let j = 1; j <= n; j++) { const t = H[j], f = Math.abs(Q[j - 1] - k), v = Math.max(0, c + (f === 0 ? 1 : f <= 5 ? -.5 : -1.2), t - .8, H[j - 1] - .8); H[j] = v; c = t; } }
      }
      for (let j = 0; j <= n; j++) if (H[j] > en) en = H[j]; if (boy < 16) continue; o.push({ e, oran: en / boy, boy });
    }
    return o.sort((a, b) => b.oran - a.oran);
  }

  /** Kütüphanedeki eserin sözlü bölümünün notaları [{ b, u, p }], ölçü yerleri korunarak. */
  function notalar(e) {
    const o = []; let b = e.misra[0].bas; e.misra.forEach((m, j) => { if (j) { let g = (((m.bas - b) % e.B) + e.B) % e.B; const s = o[o.length - 1]; if (g > .01) { const f = e.B - g; if (s && s.u - f >= .9 && Math.abs(s.b + s.u - b) < .01) { s.u -= f; b -= f; } else b += g; } } for (const x of m.n) { if (x.p) { const y = M.perde(x.p.ad), mk = M.by[e.mk], z = mk && mk.dizi.concat(mk.yeden || [], mk.ek || []).find(p => p.koma === y.koma && p.h === y.h && p.oktav === y.oktav); o.push({ b, u: x.d, p: z || Object.assign({ icra: y.koma }, y) }); } b += x.d; } }); return o;
  }
  const duz = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z]/g, '');
  /** Güftenin ilk mısraından bilinen eseri bulur. */
  function adBul(metin) { const a = duz((metin.trim().split('\n')[0] || '')); if (a.length < 9) return []; return kitap().eser.filter(e => { const b = duz(e.ad); return b.length >= 9 && (a.startsWith(b) || b.startsWith(a)); }); }

  const Ogren = { AYAR, yuru, benzer, notalar, adBul, duz, kitap, model, kur, kaliplar, seyirler, benzerlik, unut() { modeller.clear(); dag = null; } }; if (typeof module !== 'undefined' && module.exports) module.exports = Ogren; kok.Ogren = Ogren;
})(typeof globalThis !== 'undefined' ? globalThis : self);
