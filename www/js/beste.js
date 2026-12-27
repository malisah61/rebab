/* Yazıdan nota: yazılmış nota adlarını okur ya da güfteye verilen makamda ezgi kurar. */
(function (kok) {
  'use strict';
  const M = kok.Makam || (typeof require !== 'undefined' ? require('./makam.js') : null), Ogren = kok.Ogren || (typeof require !== 'undefined' ? require('./ogren.js') : null);
  const UNLU = /[aeıioöuüâîûêô]/i, duz = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[’`´]/g, "'");
  const sans = t => { let a = (t * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };

  /** Türkçe heceleme. "kudret-i" gibi tamlamalar okunduğu gibi ayrılır: kud-re-ti. */
  function hecele(kelime) {
    const w = kelime.replace(/[^\p{L}'’-]/gu, '').replace(/-(?=\p{L}{1,2}$)/u, '').replace(/-/g, ''), v = []; for (let i = 0; i < w.length; i++) if (UNLU.test(w[i])) v.push(i); if (v.length < 2) return w ? [w] : [];
    const out = []; let b = 0; for (let k = 0; k + 1 < v.length; k++) { const ar = []; for (let i = v[k] + 1; i < v[k + 1]; i++) if (/\p{L}/u.test(w[i])) ar.push(i); const kes = !ar.length ? v[k + 1] : ar.length === 1 ? ar[0] : ar[ar.length - 1]; out.push(w.slice(b, kes)); b = kes; } out.push(w.slice(b)); return out;
  }
  /** Metin → kıtalar → mısralar → heceler [{ s, son }] */
  function gufteOku(metin) {
    return metin.replace(/\r/g, '').split(/\n\s*\n/).map(k => k.split('\n').map(m => m.trim()).filter(Boolean).map(m => ({ metin: m, hece: m.split(/\s+/).flatMap(w => { const h = hecele(w); return h.map((s, i) => ({ s, son: i === h.length - 1 })); }) })).filter(m => m.hece.length)).filter(k => k.length);
  }

  // ---- ritim ----
  /** Bir mısranın hecelerini ölçülere yerleştirir. Birim sekizlik. → { yer:[birim], top } */
  function ritimKur(h, u, r) {
    const B = u.n * 8 / u.p, S = h.length, kume = new Set(); let x = 0; for (const b of u.bol) { kume.add(x); x += b * 8 / u.p; if (u.bol.length === 1) break; }
    let nB = Math.max(1, Math.ceil((S * 1.35 + 3) / B)); if (nB % 2 && nB > 1 && (nB + 1) * B <= S * 3) nB++; const T = nB * B, son = Math.min(4, Math.max(3, Math.floor(B / 2))), INF = 1e9, orta = (S - 1) / 2;
    const agir = s => (/[âîû]/i.test(s) ? 1 : 0) + (UNLU.test(s[s.length - 1] || '') ? 0 : 1), yb = p => { const q = p % B; return q === 0 ? 0 : kume.has(q) ? .25 : q % 2 === 0 ? .5 : .95; };
    const D = Array.from({ length: S }, () => new Float64Array(T + 1).fill(INF)), G = Array.from({ length: S }, () => new Int16Array(T + 1).fill(-1)); D[0][0] = 0;
    for (let i = 0; i + 1 < S; i++) { const a = agir(h[i].s), dur = h[i].son && Math.abs(i - orta) < 1.2; for (let p = 0; p < T; p++) { if (D[i][p] >= INF) continue; for (let d = 1; d <= 5 && p + d <= T - son; d++) { if (T - son - p - d < S - 2 - i) break; let c = D[i][p] + yb(p) + [0, .45 + .35 * a, a ? 0 : .15, .4 - .1 * a, .85, 1.8][d] - (dur && d >= 3 ? .8 : 0) + .4 * r(); if (d === 3 && p % 2) c += .5; if (c < D[i + 1][p + d]) { D[i + 1][p + d] = c; G[i + 1][p + d] = p; } } } }
    let e = 0, m = INF; for (let p = 0; p <= T - son; p++) { const c = D[S - 1][p] + yb(p) * 2.2 + Math.max(0, T - p - son - 2) * .5; if (c < m) { m = c; e = p; } } if (S === 1) e = 0;
    const yer = []; for (let i = S - 1; i >= 0; i--) { yer[i] = e; e = G[i][e]; } return { yer, top: T };
  }

  // ---- ezgi ----
  /** Makamın seyrine göre mısraların başlangıç, tepe ve bitiş basamakları. */
  function plan(mk, n) {
    const d = mk.dizi, K = d.findIndex(p => p.koma === mk.karar.koma), g = d.findIndex(p => p.koma === mk.guclu.koma), Gc = g >= K + 2 && g <= K + 5 ? g : K + 4, T = Math.min(d.length - 1, K + 7), c = x => Math.max(0, Math.min(d.length - 1, x));
    const P = { 'çıkıcı': [[K, Gc, Gc], [Gc, Gc + 1, K], [Gc, T, Gc], [Gc + 1, Gc + 2, K]], 'inici-çıkıcı': [[Gc, Gc + 2, Gc], [Gc, Gc + 1, K], [Gc + 1, T, Gc], [Gc + 1, Gc + 2, K]], inici: [[T, T + 1, Gc], [Gc + 1, Gc + 2, K], [T, T + 1, Gc], [Gc + 2, T, K]] }[mk.seyir];
    const sec = i => i === n - 1 ? (n > 2 ? 3 : 1) : i === 0 ? 0 : n >= 4 && i === n - 2 ? 2 : i % 2 ? 1 : 0; return { K, G: Gc, T, d, satir: Array.from({ length: n }, (_, i) => P[sec(i)].map(c)) };
  }
  function ezgiKur(pl, rt, S, [a, tepe, z], B, r) {
    const { K, G, T, d } = pl, lo = Math.max(0, K - 2), hi = Math.min(d.length - 1, Math.max(tepe, a, z) + 1), n = hi - lo + 1, ty = .35 + .25 * r(), top = rt.yer[S - 1] || 1, INF = 1e9, dir = new Set([K, K + 2, G, T]);
    const hedef = p => { const x = p / top; return x < ty ? a + (tepe - a) * x / ty : tepe + (z - tepe) * (x - ty) / (1 - ty); }, C = Array.from({ length: S }, () => new Float64Array(n).fill(INF)), Gr = Array.from({ length: S }, () => new Int16Array(n).fill(-1));
    const yer = (i, j) => .4 * Math.abs(j - hedef(rt.yer[i])) + (rt.yer[i] % B === 0 && !dir.has(j) ? .4 : 0) + .95 * r();
    for (let j = lo; j <= hi; j++) C[0][j - lo] = 1.1 * Math.abs(j - a) + .3 * r();
    for (let i = 1; i < S; i++) for (let j = lo; j <= hi; j++) { const y = yer(i, j); for (let q = lo; q <= hi; q++) { const f = Math.abs(j - q), uz = rt.yer[i] - rt.yer[i - 1] >= 3; let c = C[i - 1][q - lo] + y + [.45, 0, .6, uz ? .9 : 1.4, uz ? 1.3 : 2.2][Math.min(4, f)] + (f > 4 ? 3 : 0); if (i === S - 1 && f === 1) c -= .6; if (c < C[i][j - lo]) { C[i][j - lo] = c; Gr[i][j - lo] = q; } } }
    const s = new Array(S); let j = z; if (S === 1) return [z]; for (let i = S - 1; i >= 0; i--) { s[i] = j; j = Gr[i][j - lo]; } return s;
  }
  /** Güfte → notalar [{ b, u, p: perde, hece }]. Önce var olan eserlerden öğrenilenle kurulur; o usulde örnek yoksa makam kurallarıyla. Aynı tohum aynı ezgiyi verir. */
  function besteKur(metin, mk, usul, tohum) {
    const k = gufteOku(metin); if (!k.length) return null; const r = sans(tohum || 1), kt = k[0].slice(0, 8), oteki = k.slice(1).map(q => q.map(m => m.metin)).concat(k[0].length > 8 ? [k[0].slice(8).map(m => m.metin)] : []), og = Ogren && usul.n && Ogren.kur(kt, mk, usul, tohum || 1); if (og) return { notalar: og.notalar, oteki, ornek: og.ornek }; const u = usul.n ? usul : { n: 4, p: 4, bol: [1, 1, 1, 1] }, B = u.n * 8 / u.p, pl = plan(mk, kt.length), ks = new Map(), no = [], ez = []; let b0 = 0;
    kt.forEach((m, i) => {
      const S = m.hece.length, an = S; let rt = ks.get(an); if (!rt) { rt = ritimKur(m.hece, u, r); ks.set(an, rt); } let e = ezgiKur(pl, rt, S, pl.satir[i], B, r);
      const es = ez.findIndex((x, j) => j < i && x.S === S && x.z === pl.satir[i][2] && i - j >= 2); if (es >= 0) { const y = Math.ceil(S / 2), o = ez[es].e; if (Math.abs(o[y] - e[y - 1]) <= 2) e = e.slice(0, y).concat(o.slice(y)); } ez.push({ S, z: pl.satir[i][2], e });
      const son = i === kt.length - 1; e.forEach((j, q) => {
        const p = rt.yer[q], uz = (q + 1 < S ? rt.yer[q + 1] : rt.top) - p, h = m.hece[q], hc = h.s + (h.son ? '' : '-'), sn = q === S - 1; let pd = pl.d[j]; const s2 = e[q + 1];
        if (s2 === pl.K && j === pl.K - 1 && q === S - 2 && pl.satir[i][2] === pl.K) pd = mk.yeden;
        if (sn) { const nf = son ? 0 : uz >= 4 ? 1 : 0; no.push({ b: b0 + p, u: uz - nf, p: pd, hece: hc }); return; }
        const f = s2 - j; if (uz >= 2 && Math.abs(f) >= 2) { no.push({ b: b0 + p, u: uz - 1, p: pd, hece: hc }, { b: b0 + p + uz - 1, u: 1, p: pl.d[j + Math.sign(f)] }); }
        else if (uz >= 2 && r() < .3 && pl.d[j + 1]) { const y = f === 0 || r() < .6 ? 1 : -1, c = pl.d[Math.max(0, j + y)]; if (uz >= 3) no.push({ b: b0 + p, u: uz - 2, p: pd, hece: hc }, { b: b0 + p + uz - 2, u: 1, p: c }, { b: b0 + p + uz - 1, u: 1, p: pd }); else no.push({ b: b0 + p, u: 1, p: pd, hece: hc }, { b: b0 + p + 1, u: 1, p: c }); }
        else no.push({ b: b0 + p, u: uz, p: pd, hece: hc });
      }); b0 += rt.top;
    });
    return { notalar: no, oteki };
  }

  // ---- yazılmış nota ----
  const SOLF = { do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B' };
  const PERDELER = M.YIRMIDORT.map(k => ({ ad: duz(M.perdeAdi(k)), k })).concat([{ ad: 'hicaz', k: 26 }, { ad: 'uzzal', k: 26 }, { ad: 'neva', k: 31 }, { ad: 'asiran', k: -13 }]);
  const YAZIM = {}; for (const s of ['C4', 'C4#4', 'D4b4', 'D4b1', 'D4', 'D4#4', 'E4b4', 'E4b1', 'E4', 'F4', 'F4#1', 'F4#4', 'F4#5', 'G4b1', 'G4', 'G4#4', 'G4#5', 'A4b1', 'A4', 'B4b5', 'B4b4', 'B4b1', 'B4', 'C5b1']) { const p = M.perde(s); YAZIM[((p.koma % 53) + 53) % 53] = p; }
  const komadan = (k, mk) => { const e = mk.dizi.concat(mk.yeden, mk.ek).find(p => ((p.koma - k) % 53) === 0) || YAZIM[((k % 53) + 53) % 53]; if (!e) return null; const o = Math.round((k - e.koma) / 53); return Object.assign({}, e, { koma: e.koma + 53 * o, icra: e.icra + 53 * o, oktav: e.oktav + o }); };
  /** "la sol la- si, do/4 | ince re sus" → { notalar, hatalar:[kelime] }. Birim sekizlik; "-" bir birim uzatır. */
  function notaOku(metin, mk) {
    let t = ' ' + duz(metin).replace(/[|\n\r;,()\[\]]+/g, ' ').replace(/[–—]/g, '-').replace(/\s+/g, ' ') + ' '; const say = [];
    const cok = PERDELER.filter(p => p.ad.includes(' ')).sort((a, b) => b.ad.length - a.ad.length); for (const p of cok) t = t.split(' ' + p.ad).map((x, i) => i && /^[\s\-/.']/.test(x) ? x : i ? p.ad.slice(p.ad.indexOf(' ')) + x : x).join('\u0001').replace(/\u0001/g, () => ' @' + p.k);
    const no = [], hata = []; let b = 0, once = null, ok = 0; const lo = mk.dizi[0].koma - 9, hi = mk.dizi[mk.dizi.length - 1].koma + 9;
    for (let w of t.trim().split(' ')) {
      if (!w) continue; if (/^(ince|tiz)$/.test(w)) { ok = 1; continue; } if (/^(kalin|pest|kaba)$/.test(w)) { ok = -1; continue; }
      if (/^-+$/.test(w)) { if (no.length) { const s = no[no.length - 1]; s.u += w.length; b += w.length; } continue; }
      if (/^(diyez|bemol|naturel|bekar)$/.test(w) && no.length && no[no.length - 1].harf) { const s = no[no.length - 1], q = arizali(s.harf, w === 'diyez' ? '#' : w === 'bemol' ? 'b' : 'n', 0, mk); s.p = oktavSec(q, s.once, mk, s.ok, lo, hi); once = s.p.koma; continue; }
      const m = /^(@-?\d+|[a-z]+?)(?:(#|b(?!e)|♯|♭|♮)(\d)?)?('*)(-*)(?:\/(\d+)(\.?))?$/.exec(w); if (!m) { hata.push(w); continue; }
      let u = 1 + m[5].length; if (m[6]) { u = 8 / +m[6] * (m[7] ? 1.5 : 1); if (![8, 4, 2, 1, .5, .25, 12, 6, 3, 1.5, .75].includes(u)) u = 1; u += m[5].length; }
      if (/^(sus|s|es)$/.test(m[1])) { b += u; ok = 0; continue; }
      let p = null, harf = SOLF[m[1]]; const yon = ok || (m[4] ? m[4].length : 0);
      if (harf) { const ar = m[2] ? (/[#♯]/.test(m[2]) ? '#' : /[b♭]/.test(m[2]) ? 'b' : 'n') : null; p = oktavSec(ar ? arizali(harf, ar, +m[3] || 0, mk) : yerler(harf, mk), once, mk, yon, lo, hi); }
      else { const q = m[1][0] === '@' ? +m[1].slice(1) : (PERDELER.find(x => x.ad === m[1]) || {}).k; if (q !== undefined) p = komadan(q, mk); }
      if (!p) { hata.push(w); continue; } no.push({ b, u, p, harf, once, ok: yon }); once = p.koma; b += u; ok = 0;
    }
    return { notalar: no.map(n => ({ b: n.b, u: n.u, p: n.p })), hatalar: hata };
  }
  const kay = (p, o) => Object.assign({}, p, { koma: p.koma + 53 * o, icra: p.icra + 53 * o, oktav: p.oktav + o });
  /** Bir harfin bu makamdaki bütün yerleri: önce dizideki kendi yazımı, dizinin dışında oktav katları. */
  const yerler = (h, mk) => { let a = mk.dizi.filter(p => p.h === h); if (!a.length) a = mk.dizi.concat(mk.yeden, mk.ek).filter(p => p.h === h); if (!a.length) a = [M.perde(h + '4')]; const o = a.slice(); for (let k = -3; k <= 3; k++) for (const p of a) { const q = kay(p, k); if (!o.some(x => x.oktav === q.oktav)) o.push(q); } return o; };
  const katlar = p => [-3, -2, -1, 0, 1, 2, 3].map(o => kay(p, o));
  const arizali = (h, a, k, mk) => { if (a === 'n') return katlar(M.perde(h + '4')); const s = a === '#' ? 1 : -1; if (k && [1, 4, 5, 8].includes(k)) return katlar(M.perde(h + '4' + a + k)); const q = mk.dizi.concat(mk.yeden, mk.ek).find(p => p.h === h && Math.sign(p.ariza) === s); return katlar(q || M.perde(h + '4' + (a === '#' ? '#4' : 'b5'))); };
  function oktavSec(ps, once, mk, yon, lo, hi) { let e = null; const bas = once === null ? mk.karar.koma + 6 : once; for (const p of ps) { const k = p.koma, c = yon > 0 ? Math.abs(k - (mk.karar.koma + 53)) : yon < 0 ? Math.abs(k - (mk.karar.koma - 18)) : Math.abs(k - bas) - (k > bas ? .5 : 0) + (k < lo || k > hi ? 40 : 0) + (k < mk.karar.koma - 10 ? 12 : 0); if (!e || c < e.c) e = { c, p }; } return e.p; }

  /** Notalardan uygulamanın eser yapısı (ses kaydı olmadan). */
  function cozumYap(no, mk, usul, tempo, rast) {
    const ks = no.map(n => n.p.icra), lo = Math.min(...ks) - 14, hi = Math.max(...ks) + 14, mer = M.merdiven(mk, lo, hi).map(x => Object.assign({}, x, { yer: x.koma, pay: 0 })); let top = 0;
    for (const n of no) { let q = mer.find(x => x.nota === n.p.koma && x.h === n.p.h); if (!q) { q = { koma: n.p.icra, nota: n.p.koma, h: n.p.h, oktav: n.p.oktav, ariza: n.p.ariza, bedel: 0, yer: n.p.icra, pay: 0 }; mer.push(q); } q.bedel = Math.min(q.bedel, .3); q.pay += n.u; top += n.u; } mer.sort((a, b) => a.koma - b.koma); mer.forEach(q => { q.pay /= top; });
    const birim = 60 / tempo / 2, notalar = no.map(n => { const s = { t: .15 + n.b * birim, d: n.u * birim, i: mer.findIndex(x => x.nota === n.p.koma && x.h === n.p.h), koma: n.p.icra, guc: 0, b: n.b, u: n.u }; if (n.hece) s.hece = n.hece; return s; }), son = notalar[notalar.length - 1], kararHz = rast * Math.pow(2, mk.karar.koma / 53);
    return { makam: mk.id, kararHz, rast, adaylar: [{ id: mk.id, puan: 1, kararHz }], kararlar: [], merdiven: mer, notalar, birim, ceyrek: 2, usul: usul.id, baslar: [0], vurusGuven: 1, izgara: [], kayma: null, sure: son.t + son.d + .6, sonNota: son.t + son.d };
  }
  const Beste = { hecele, gufteOku, besteKur, notaOku, cozumYap, duz }; if (typeof module !== 'undefined' && module.exports) module.exports = Beste; kok.Beste = Beste;
})(typeof globalThis !== 'undefined' ? globalThis : self);
