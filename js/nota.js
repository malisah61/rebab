/* Perde çizgisini notalara böler, vuruşu bulur ve nota değerlerine yerleştirir. */
(function (kok) {
  'use strict';
  const Makam = kok.Makam || (typeof require !== 'undefined' ? require('./makam.js') : null);

  /** Kayıttaki gerçek perde yerleri: merdivenin basamaklarını dağılımın yığıldığı yere kaydırır. */
  function ayarla(kom, guc, mer) {
    const lo = Math.floor(mer[0].koma) - 4, n = (Math.ceil(mer[mer.length - 1].koma) + 5 - lo) * 4, h = new Float64Array(n);
    for (let t = 1; t < kom.length - 1; t++) { const k = kom[t]; if (!isFinite(k) || !isFinite(kom[t - 1]) || !isFinite(kom[t + 1]) || Math.abs(kom[t + 1] - kom[t - 1]) > 1.2) continue; const i = Math.round((k - lo) * 4); if (i >= 0 && i < n) h[i]++; }
    const s = new Float64Array(n); let top = 0; for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let j = -4; j <= 4; j++) { const w = Math.exp(-.5 * (j / 2) ** 2); if (i + j >= 0 && i + j < n) { a += w * h[i + j]; b += w; } } s[i] = a / b; top += h[i]; }
    return mer.map(b => {
      const r = b.bedel > .5 ? .9 : b.bedel ? 1.3 : 2, i0 = Math.max(0, Math.round((b.koma - r - lo) * 4)), i1 = Math.min(n - 1, Math.round((b.koma + r - lo) * 4)); let a = 0, w = 0, m = 0, im = i0;
      for (let i = i0; i <= i1; i++) if (s[i] > m) { m = s[i]; im = i; }
      for (let i = i0; i <= i1; i++) if (s[i] > m * .55) { a += s[i] * (i / 4 + lo); w += s[i]; }
      const pay = w / Math.max(1, top); let d = w ? a / w - b.koma : 0; d *= Math.min(1, pay * 60); d = Math.max(-1.6, Math.min(1.6, d));
      // geçici perdenin kendi tepesi yoksa (komşu perdenin eteği ise) yerinde bırakılır ve zorlaştırılır:
      // uşşakta pest basılan segâh kürdî sanılmasın
      if (b.bedel && (im === i0 || im === i1)) return Object.assign({}, b, { yer: b.koma, bedel: Math.max(.8, b.bedel), pay: 0 });
      return Object.assign({}, b, { yer: b.koma + d, pay });
    });
  }

  /** Akort kayması: eşliksiz okuyuşta ses, eski plakta devir yavaşça kayar. Pencerelerin perde dağılımını
      birbirine oturtarak kaymayı (koma) bulur; belirgin değilse null döner. */
  function kaymaBul(kom, adim) {
    const T = kom.length, W = Math.round(14 / adim), H = Math.round(3.5 / adim), nw = Math.floor((T - W) / H) + 1; if (nw < 6) return null;
    const LO = -45, N = 700, Q = 5, pen = [];   // 0,2 komalık dilimler
    for (let w = 0; w < nw; w++) { const h = new Float64Array(N); let s = 0; for (let t = w * H + 2; t < w * H + W - 2; t++) { const k = kom[t]; if (!isFinite(k) || !isFinite(kom[t - 2]) || !isFinite(kom[t + 2]) || Math.abs(kom[t + 2] - kom[t - 2]) > .8) continue; const i = Math.round((k - LO) * Q); if (i >= 0 && i < N) { h[i]++; s++; } } pen.push({ h, s }); }
    const D = 40, dn = 2 * D + 1; let del = new Float64Array(nw);   // ±8 koma
    for (let tur = 0; tur < 5; tur++) {
      const g = new Float64Array(N); pen.forEach((p, w) => { const d = Math.round(del[w] * Q); for (let i = 0; i < N; i++) if (p.h[i] && i - d >= 0 && i - d < N) g[i - d] += p.h[i]; });
      const y = new Float64Array(N), sg = tur < 2 ? 5 : 3; let top = 0; for (let i = 0; i < N; i++) { if (!g[i]) continue; for (let j = -4 * sg; j <= 4 * sg; j++) if (i + j >= 0 && i + j < N) y[i + j] += g[i] * Math.exp(-.5 * (j / sg) ** 2); top += g[i]; }
      const lg = new Float64Array(N), ta = top * .004 || 1; for (let i = 0; i < N; i++) lg[i] = Math.log(y[i] + ta);
      const S = pen.map(p => { const o = new Float64Array(dn); for (let d = -D; d <= D; d++) { let s = 0; for (let i = 0; i < N; i++) if (p.h[i]) { const j = i - d; s += p.h[i] * (j >= 0 && j < N ? lg[j] : Math.log(ta)); } o[d + D] = s / Math.max(60, p.s); } return o; });
      // düzgün yol
      const C = [Float64Array.from(S[0])], G = []; for (let w = 1; w < nw; w++) { const c = new Float64Array(dn), b = new Int16Array(dn); for (let d = 0; d < dn; d++) { let m = -Infinity, k = d; for (let e = Math.max(0, d - 5); e <= Math.min(dn - 1, d + 5); e++) { const v = C[w - 1][e] - .035 * Math.abs(d - e); if (v > m) { m = v; k = e; } } c[d] = m + S[w][d]; b[d] = k; } C.push(c); G.push(b); }
      let d = 0; for (let e = 1; e < dn; e++) if (C[nw - 1][e] > C[nw - 1][d]) d = e; const y2 = new Float64Array(nw); for (let w = nw - 1; w >= 0; w--) { y2[w] = (d - D) / Q; if (w) d = G[w - 1][d]; }
      const o = Array.from(y2).sort((a, b) => a - b)[nw >> 1]; for (let w = 0; w < nw; w++) del[w] = y2[w] - o;
    }
    let en = 0; for (const d of del) en = Math.max(en, Math.abs(d)); if (en < .5) return null;
    const c = new Float32Array(T), orta = w => w * H + W / 2; for (let t = 0; t < T; t++) { const x = (t - W / 2) / H, a = Math.max(0, Math.min(nw - 1, Math.floor(x))), b = Math.min(nw - 1, a + 1), q = Math.max(0, Math.min(1, x - a)); c[t] = del[a] * (1 - q) + del[b] * q; }
    const w = Math.round(3 / adim), z = new Float32Array(T); let s = 0, k = 0; for (let t = -w; t < T; t++) { if (t + w < T) { s += c[t + w]; k++; } if (t - w - 1 >= 0) { s -= c[t - w - 1]; k--; } if (t >= 0) z[t] = s / k; } return z;
  }

  const VARS = { sigma: 1.7, tavan: 6, gecis: 22, bosluk: .9, atak: 7, kisa: .07, sade: 1 };

  /** f0 (Hz), guc, adim (sn) → notalar [{ t, d, i (basamak), koma (duyulan ort.), guc }] ve ayarlanmış merdiven. */
  function bol(f0, guc, adim, kararHz, mk, ayar) {
    const o = Object.assign({}, VARS, ayar), T = f0.length, rast = kararHz / Math.pow(2, mk.karar.koma / 53), kom = new Float32Array(T).fill(NaN); let a = Infinity, b = -Infinity;
    const son = []; for (let t = 0; t < T; t++) if (f0[t] > 0) kom[t] = 53 * Math.log2(f0[t] / rast) - (o.kayma ? o.kayma[t] : 0);
    for (const k of kom) if (isFinite(k)) son.push(k);
    if (son.length < 10) return { notalar: [], merdiven: [], rast };
    son.sort((x, y) => x - y); a = son[Math.floor(son.length * .002)] - 3; b = son[Math.floor(son.length * .998)] + 3;
    const mer = ayarla(kom, guc, Makam.merdiven(mk, a, b)), S = mer.length;
    // yerel seviyeye göre güven
    const db = new Float32Array(T), gs = Array.from(guc).filter(x => x > 0).sort((x, y) => x - y), ref = gs[Math.floor(gs.length * .8)] || 1; for (let t = 0; t < T; t++) db[t] = 20 * Math.log10(guc[t] / ref + 1e-4);
    // Viterbi: S basamak + sus
    const yu = o.yuru ? o.yuru(mk, mer) : null, on = new Float64Array(S + 1), mal = new Float64Array(S + 1), geri = new Int16Array(T * (S + 1)), g = o.gecis * o.sade;
    for (let t = 0; t < T; t++) {
      let eb = Infinity, kim = 0; for (let s = 0; s <= S; s++) if (mal[s] < eb) { eb = mal[s]; kim = s; }
      const ses = isFinite(kom[t]), w = ses ? Math.max(.25, Math.min(1, 1 + (db[t] + 8) / 24)) : 1, i0 = t * (S + 1);
      if (yu) on.set(mal);
      for (let s = 0; s <= S; s++) {
        let m = mal[s], q = s; if (yu && s < S) { for (let z = 0; z <= S; z++) { if (z === s) continue; const c = on[z] + (z === S ? g * .6 : g + yu[z * S + s]); if (c < m) { m = c; q = z; } } } else { const gc = eb + (s === S || kim === S ? g * .6 : g); if (gc < m) { m = gc; q = kim; } }
        let e; if (s === S) e = ses ? o.tavan * .75 * w : 0; else if (!ses) e = o.bosluk; else { const d = (kom[t] - mer[s].yer) / o.sigma; e = Math.min(o.tavan, d * d + mer[s].bedel * .9) * w; }
        mal[s] = m + e; geri[i0 + s] = q;
      }
      if (t % 200 === 0) { let m = Infinity; for (let s = 0; s <= S; s++) if (mal[s] < m) m = mal[s]; for (let s = 0; s <= S; s++) mal[s] -= m; }
    }
    const yol = new Int16Array(T); let s = 0; for (let q = 1; q <= S; q++) if (mal[q] < mal[s]) s = q;
    for (let t = T - 1; t >= 0; t--) { yol[t] = s; s = geri[t * (S + 1) + s]; }
    // parçalar
    let par = []; for (let t = 0; t < T;) { let u = t; while (u < T && yol[u] === yol[t]) u++; if (yol[t] < S) par.push([t, u, yol[t]]); t = u; }
    // aynı perdede yeniden vurulan / hecelenen notalar: ses şiddetindeki ani yükseliş
    const yum = new Float32Array(T); for (let t = 0; t < T; t++) { let x = 0, n = 0; for (let j = -1; j <= 1; j++) if (t + j >= 0 && t + j < T) { x += db[t + j]; n++; } yum[t] = x / n; }
    const enAz = Math.round(.11 / adim), bolunmus = [];
    for (const [p, u, i] of par) {
      const kes = []; let t = p + enAz;
      while (t < u - enAz) {
        let mn = Infinity, mx = -Infinity; for (let j = Math.max(p, t - 8); j <= t; j++) if (yum[j] < mn) mn = yum[j]; for (let j = t; j <= Math.min(u - 1, t + 7); j++) if (yum[j] > mx) mx = yum[j];
        if (mx - mn > o.atak && mx > -26) { let e = t, r = -1; for (let q = Math.max(p + enAz, t - 6); q < Math.min(u - enAz, t + 8); q++) { const f = yum[Math.min(u - 1, q + 2)] - yum[Math.max(p, q - 2)]; if (f > r) { r = f; e = q; } } kes.push(e); t = e + enAz; } else t++;
      }
      let q = p; for (const k of kes) { bolunmus.push([q, k, i]); q = k; } bolunmus.push([q, u, i]);
    }
    const notalar = bolunmus.filter(x => (x[1] - x[0]) * adim >= o.kisa).map(([p, u, i]) => {
      let x = 0, n = 0, gg = -90; const k0 = p + Math.floor((u - p) * .2), k1 = u - Math.floor((u - p) * .15); for (let t = k0; t < k1; t++) if (isFinite(kom[t]) && Math.abs(kom[t] - mer[i].yer) < 4) { x += kom[t]; n++; } for (let t = p; t < u; t++) if (db[t] > gg) gg = db[t];
      return { t: p * adim, d: (u - p) * adim, i, koma: n ? x / n : mer[i].yer, guc: gg };
    });
    return { notalar, merdiven: mer, rast };
  }

  // ---------- Vuruş ızgarası ----------
  /** En küçük düzenli birim (sn): notalar arası sürelerin ortak katı. */
  function birimBul(notalar, vurus, adim) {
    const on = notalar.map(n => n.t), ag = notalar.map(n => Math.min(1, n.d / .25)), P = [], enk = .13, enb = .62;
    for (let p = enk; p <= enb; p *= 1.006) P.push(p);
    // vuruş işlevinin özilintisi
    const T = vurus.length; let or = 0; for (const v of vurus) or += v; or /= T || 1; let v0 = 0; const x = Float32Array.from(vurus, v => Math.max(0, v - or)); for (const v of x) v0 += v * v;
    const oz = L => { let s = 0; const a = Math.floor(L), f = L - a; for (let t = a + 1; t < T; t++) s += x[t] * (x[t - a] * (1 - f) + x[t - a - 1] * f); return s / (v0 || 1); };
    let en = -9, eb = .25; const puan = [];
    for (const p of P) {
      let s = 0, w = 0;
      for (let i = 0; i < on.length; i++) for (let j = i + 1; j < Math.min(on.length, i + 7); j++) { const d = on[j] - on[i]; if (d > 2.4) break; if (d < .06) continue; const g = Math.min(ag[i], ag[j]) / (1 + d); s += g * Math.cos(2 * Math.PI * d / p); w += g; }
      const c = w ? s / w : 0, a = T ? (oz(p / adim) + oz(2 * p / adim) + .5 * oz(4 * p / adim)) / 2.5 : 0;
      const q = c + .5 * a - .10 * Math.abs(Math.log2(p / .28)); puan.push(q); if (q > en) { en = q; eb = p; }
    }
    return { birim: eb, guven: en, P, puan };
  }
  /** Birim aralıklı, hızı hafifçe esneyebilen vuruş çizgisi (dinamik programlama). */
  function izgara(notalar, vurus, adim, birim, siki) {
    const T = vurus.length, P = birim / adim, O = new Float32Array(T); let or = 0, sd = 0; for (const v of vurus) or += v; or /= T; for (const v of vurus) sd += (v - or) ** 2; sd = Math.sqrt(sd / T) || 1;
    for (let t = 0; t < T; t++) O[t] = .35 * Math.max(-.5, Math.min(3, (vurus[Math.min(T - 1, t + 1)] - or) / sd));
    for (const n of notalar) { const c = n.t / adim, w = Math.min(1.4, .5 + n.d / birim * .35) * 1.6; for (let t = Math.max(0, Math.floor(c - 8)); t < Math.min(T, c + 9); t++) O[t] += w * Math.exp(-.5 * ((t - c) / 2.6) ** 2); }
    const C = new Float32Array(T), G = new Int32Array(T).fill(-1), a = Math.max(1, Math.round(P * .7)), b = Math.round(P * 1.4), ce = new Float32Array(b + 1); for (let q = a; q <= b; q++) ce[q] = siki * Math.log(q / P) ** 2;
    for (let t = 0; t < T; t++) { let m = 0, k = -1; for (let q = a; q <= b && q <= t; q++) { const v = C[t - q] - ce[q]; if (v > m || k < 0) { m = v; k = t - q; } } C[t] = O[t] + (k >= 0 ? Math.max(m, 0) : 0); G[t] = k >= 0 && m > 0 ? k : -1; }
    let e = T - 1; for (let t = Math.max(0, T - b); t < T; t++) if (C[t] > C[e]) e = t;
    const y = []; while (e >= 0) { y.push(e * adim); e = G[e]; } return y.reverse();
  }
  /** Bir birime sığmayacak kadar sık notaların en kısalarını çarpmaya çevirir. */
  function seyrelt(no, bir) {
    no = no.map(n => Object.assign({}, n)); const bitisik = (a, b) => b && b.t - (a.t + a.d) < .07;
    for (let tur = 0; tur < 6; tur++) {
      let degisti = false; for (let i = 0; i < no.length; i++) {
        const n = no[i]; if (n.carpma || n.d >= .62 * bir) continue; let j = i + 1; while (no[j] && no[j].carpma) j++; let k = i - 1; while (k >= 0 && no[k].carpma) k--; const s = no[j], o = no[k], sag = bitisik(n, s) ? s.d : -1, sol = o && bitisik(o, n) ? o.d : -1; if (sag < 0 && sol < 0) continue;
        if (Math.max(sag, sol) < n.d) continue; if (n.d > .2 && Math.min(sag < 0 ? 9 : sag, sol < 0 ? 9 : sol) > 1.3 * bir) continue;
        if (sag >= sol * .6 && sag > 0) { if (s.i === n.i) { s.d = s.t + s.d - n.t; s.t = n.t; no.splice(i, 1); } else { n.carpma = true; s.d = s.t + s.d - n.t; s.t = n.t; } } else { o.d = n.t + n.d - o.t; no.splice(i, 1); } degisti = true; i--; if (i < -1) i = -1;
      } if (!degisti) break;
    } return no;
  }
  /** Notaları ızgaraya oturtur: her notaya baş (birim) ve uzunluk (birim) verir; yarım birimlere izin verir. */
  function oturt(notalar, iz, yarim) {
    if (iz.length < 3) return notalar.map((n, i) => Object.assign({}, n, { b: i * 2, u: 2 }));
    const n0 = iz.length, bir = (iz[n0 - 1] - iz[0]) / (n0 - 1), yer = t => { if (t <= iz[0]) return (t - iz[0]) / bir; if (t >= iz[n0 - 1]) return n0 - 1 + (t - iz[n0 - 1]) / bir; let a = 0, b = n0 - 1; while (b - a > 1) { const m = (a + b) >> 1; if (iz[m] <= t) a = m; else b = m; } return a + (t - iz[a]) / (iz[b] - iz[a]); };
    if (yarim === false) notalar = seyrelt(notalar, bir);
    const x = notalar.map(n => n.carpma ? null : yer(n.t)), sr = x.map((v, i) => v === null ? -1 : i).filter(i => i >= 0);
    if (sr.length < x.length) { const o = oturt(sr.map(i => notalar[i]), iz, yarim), r = []; let j = 0; notalar.forEach((n, i) => { if (n.carpma) r.push(Object.assign({}, n, { b: o[Math.min(j, o.length - 1)].b, u: 0 })); else r.push(o[j++]); }); return r; }
    const N = x.length; if (!N) return []; const enaz = yarim === false ? 1 : .5;
    // her başlangıç için olası yerler: tam birim (tercih) ya da yarım; sıra korunur
    const ad = x.map(v => { const r = Math.round(v), s = yarim === false ? [r - 2, r - 1, r, r + 1, r + 2] : [r - 1, r, r + 1, Math.floor(v) + .5, Math.floor(v) - .5, Math.floor(v) + 1.5]; return [...new Set(s)].map(p => ({ p, c: ((v - p) / .26) ** 2 + (p % 1 ? 2.2 : 0) + (p % 2 ? .12 : 0) })); });
    const D = ad.map(a => a.map(q => ({ m: Infinity, k: -1 }))); ad[0].forEach((q, j) => { D[0][j].m = q.c; });
    for (let i = 1; i < N; i++) ad[i].forEach((q, j) => { ad[i - 1].forEach((r, l) => { const g = q.p - r.p; if (g < enaz) return; const m = D[i - 1][l].m + q.c + .6 * Math.max(0, Math.abs(g - (x[i] - x[i - 1])) - .15); if (m < D[i][j].m) D[i][j] = { m, k: l }; }); });
    let j = 0; const s = D[N - 1]; for (let q = 1; q < s.length; q++) if (s[q].m < s[j].m) j = q;
    const bas = new Array(N); if (!isFinite(s[j].m)) { let p = -1; for (let i = 0; i < N; i++) { p = Math.max(p + enaz, Math.round(x[i] / enaz) * enaz); bas[i] = p; } } else for (let i = N - 1; i >= 0; i--) { bas[i] = ad[i][j].p; j = D[i][j].k; }
    return notalar.map((n, i) => {
      const son = yer(n.t + n.d), ust = i + 1 < N ? bas[i + 1] - bas[i] : Math.max(1, Math.round(son - bas[i]));
      let u = ust; if (i + 1 < N) { const bos = bas[i + 1] - son; if (bos > .8 && notalar[i + 1].t - (n.t + n.d) > .16) u = Math.max(enaz, Math.min(ust, Math.max(1, Math.round(son - bas[i])))); }
      return Object.assign({}, n, { b: bas[i], u });
    });
  }

  /** Çok kısa geçiş sesleri çarpma olur (asıl notanın önüne küçük yazılır). sade: 0 sade (atılır), 1 olağan, 2 ayrıntılı. */
  function carpmalar(no, sade) {
    const o = []; for (let i = 0; i < no.length; i++) {
      const n = no[i], s = no[i + 1]; if (n.carpma) { if (sade !== 0) o.push(Object.assign({}, n)); continue; } const kisa = n.d < (sade === 2 ? .085 : sade === 0 ? .17 : .125) && n.u <= 1 && s && s.t - (n.t + n.d) < .06 && s.i !== n.i && s.d > n.d * 1.4;
      if (!kisa) { o.push(Object.assign({}, n)); continue; }
      const m = Object.assign({}, s, { b: n.b, u: s.b + s.u - n.b }); no = no.slice(); no[i + 1] = m;
      if (sade === 0) { no[i + 1].t = n.t; no[i + 1].d = s.t + s.d - n.t; } else o.push(Object.assign({}, n, { carpma: true, u: 0 }));
    } return o;
  }

  // ---------- Usul ----------
  /* n/p: ölçü; bol: vuruş kümeleri (sekizlik ya da payda birimiyle); darp: [süre, d|t] düm-tek kalıbı. */
  const USUL = [
    ['nimsofyan', 'Nim Sofyan', 2, 4, [1, 1], 'd1 t1'], ['semai', 'Semâî', 3, 4, [1, 1, 1], 'd1 t1 t1'], ['sofyan', 'Sofyan', 4, 4, [1, 1, 1, 1], 'd2 t1 t1'],
    ['turkaksagi', 'Türk Aksağı', 5, 8, [2, 3], 'd2 t2 t1'], ['yuruksemai', 'Yürük Semâî', 6, 8, [3, 3], 'd1 t1 t1 d1 t2'], ['yuruksemai4', 'Ağır (6/4) Semâî', 6, 4, [1, 1, 1, 1, 1, 1], 'd1 t1 t1 d1 t2'],
    ['devrihindi', 'Devr-i Hindî', 7, 8, [3, 2, 2], 'd1 t2 d2 t2'], ['devrituran', 'Devr-i Tûran', 7, 8, [2, 2, 3], 'd2 t2 t3'], ['duyek', 'Düyek', 8, 8, [2, 2, 2, 2], 'd1 t2 t1 d2 t2'], ['musemmen', 'Müsemmen', 8, 8, [3, 2, 3], 'd3 t2 t3'],
    ['aksak', 'Aksak', 9, 8, [2, 2, 2, 3], 'd2 t2 d2 t2 t1'], ['evfer', 'Evfer', 9, 8, [2, 2, 2, 3], ''], ['agiraksak', 'Ağır Aksak', 9, 4, [2, 2, 2, 3], 'd2 t2 d2 t2 t1'], ['agirduyek', 'Ağır Düyek', 8, 4, [2, 2, 2, 2], 'd1 t2 t1 d2 t2'], ['aksaksemai', 'Aksak Semâî', 10, 8, [3, 2, 2, 3], 'd2 t1 t2 d2 t2 t1'], ['curcuna', 'Curcuna', 10, 16, [3, 2, 2, 3], 'd2 t1 t2 d2 t2 t1'],
    ['frenkcin', 'Frenkçin', 12, 4, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], ''], ['nimevsat', 'Nim Evsat', 13, 8, [3, 2, 2, 2, 2, 2], ''], ['devrirevan', 'Devr-i Revân', 14, 8, [3, 2, 2, 3, 2, 2], ''], ['cifteduyek', 'Çifte Düyek', 16, 4, Array(16).fill(1), ''],
    ['evsat', 'Evsat', 26, 8, Array(13).fill(2), ''], ['devrikebir', 'Devr-i Kebîr', 28, 4, Array(28).fill(1), ''], ['muhammes', 'Muhammes', 32, 4, Array(32).fill(1), ''], ['serbest', 'Usulsüz (serbest)', 0, 4, [1], '']
  ].map(u => ({ id: u[0], ad: u[1], n: u[2], p: u[3], bol: u[4], darp: u[5].split(' ').filter(Boolean).map(x => [+x.slice(1), x[0]]) }));
  const usulBul = id => USUL.find(u => u.id === id) || USUL[2];

  /** Usulün düm-tek vuruşlarının eserdeki zamanları: [{ t, tur, g }] */
  function vuruslar(c) {
    const u = usulBul(c.usul); if (!u.n || !c.notalar.length) return []; const br = c.ceyrek * 4 / u.p, N = u.n * br, kalip = u.darp.length ? u.darp : u.bol.map((x, i) => [x, i ? 't' : 'd']), iz = c.izgara || [], L = iz.length, z = b => { if (L < 3) return .15 + b * c.birim; if (b <= 0) return iz[0] + b * c.birim; if (b >= L - 1) return iz[L - 1] + (b - L + 1) * c.birim; const a = Math.floor(b); return iz[a] + (iz[a + 1] - iz[a]) * (b - a); };
    const ilk = c.notalar[0], sonN = c.notalar[c.notalar.length - 1], m = c.baslar.slice().sort((a, b) => a - b), o = []; let b = m[0]; while (b > ilk.b) b -= N; const son = sonN.b + Math.max(1, sonN.u); let g = 0;
    while (b < son && g++ < 5000) { const k = m.find(x => x > b + .5 && x < b + N - .5), e = k === undefined ? b + N : k; let p = b; for (const [s, t] of kalip) { if (p >= e - .1 || p >= son) break; if (p >= ilk.b - .1) o.push({ t: z(p), tur: t, g: p === b ? 1 : .8 }); p += s * br; } b = e; }
    return o;
  }

  /** Ölçü uzunluğu ve başı: uzun notaların ve vuruşların hangi aralıkla yinelendiğine bakar. b,u: birim cinsinden; ceyrek: bir çeyrekteki birim. */
  function olcuTahmin(notalar, vurus, iz, adim, ceyrek) {
    const n = iz.length; if (n < 24 || !notalar.length) return { usul: 'sofyan', bas: 0, guven: 0 };
    let or = 0, sd = 0; for (const v of vurus) or += v; or /= vurus.length; for (const v of vurus) sd += (v - or) ** 2; sd = Math.sqrt(sd / vurus.length) || 1;
    const A = new Float64Array(n); for (let i = 0; i < n; i++) { const t = Math.round(iz[i] / adim); let m = 0; for (let j = -2; j <= 3; j++) m = Math.max(m, vurus[t + j] || 0); A[i] = .45 * Math.max(0, Math.min(3, (m - or) / sd)); }
    for (const x of notalar) { const b = Math.round(x.b); if (b >= 0 && b < n) A[b] += .5 + Math.min(1.6, .5 * Math.sqrt(x.u)); }
    let s = 0; for (const v of A) s += v; s /= n; const Z = A.map(v => v - s); let e = 0; for (const v of Z) e += v * v;
    // ezginin yinelenmesi: aynı yerde aynı perde
    const P = new Float64Array(n).fill(NaN); for (const x of notalar) for (let i = Math.max(0, Math.round(x.b)); i < Math.min(n, Math.round(x.b + x.u)); i++) P[i] = x.i;
    const oz = L => { let a = 0; for (let i = L; i < n; i++) a += Z[i] * Z[i - L]; return a / e * n / (n - L); }, ay = L => { let a = 0, c = 0; for (let i = L; i < n; i++) if (!isNaN(P[i]) && !isNaN(P[i - L])) { c++; if (P[i] === P[i - L]) a++; } return c > 20 ? a / c : 0; };
    const ADAY = [['sofyan', 4, .06], ['semai', 3, 0], ['turkaksagi', 2.5, -.02], ['devrihindi', 3.5, 0], ['aksak', 4.5, 0], ['aksaksemai', 5, -.01], ['nimsofyan', 2, 0]]; let en = -9, ad = ADAY[0];
    for (const a of ADAY) { const N = a[1] * ceyrek; if (N % 1 || N * 3 > n) continue; const p = (oz(N) + .7 * oz(2 * N) + .4 * oz(3 * N)) / 2.1 + .5 * (ay(2 * N) - ay(2 * N + (ceyrek > 2 ? 2 : 1))) + a[2] - (a[1] === 2 ? .03 : 0); if (p > en) { en = p; ad = a; } }
    const N = ad[1] * ceyrek; let eb = 0, em = -Infinity; for (let f = 0; f < N; f++) { let a = 0, c = 0; for (let i = f; i < n; i += N) { a += A[i]; c++; } let k = a / c; const s2 = notalar[notalar.length - 1]; if (((Math.round(s2.b) - f) % N + N) % N === 0) k += .35; if (k > em) { em = k; eb = f; } }
    return { usul: ad[0] === 'sofyan' ? 'duyek' : ad[0], bas: eb, guven: en, ceyrek };
  }

  const Nota = { vuruslar, seyrelt, carpmalar, USUL, usulBul, olcuTahmin, kaymaBul, bol, ayarla, birimBul, izgara, oturt, VARS };
  if (typeof module !== 'undefined' && module.exports) module.exports = Nota; kok.Nota = Nota;
})(typeof globalThis !== 'undefined' ? globalThis : self);
